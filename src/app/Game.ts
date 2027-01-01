import * as THREE from 'three';
import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { AssetCache } from '@/engine/assets/AssetCache';
import { GameLoop } from '@/engine/loop/GameLoop';
import { InputManager } from '@/engine/input/InputManager';
import { PhysicsWorld } from '@/engine/physics/PhysicsWorld';
import { createRenderer, type RendererHandle } from '@/engine/renderer/createRenderer';
import { SceneManager, type SceneContext } from '@/engine/scene/SceneManager';
import { createEventBus } from '@/shared/events/eventBus';
import type { GameEventBus, GameEvents } from '@/shared/events/gameEvents';
import { DevTestScene } from '@/world/environment/DevTestScene';
import type { RuntimeStats } from './runtimeStats';

const STATS_INTERVAL_MS = 250;
const CAMERA_FOV_DEGREES = 60;

export interface GameOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  signal: AbortSignal;
  onStats: (stats: RuntimeStats) => void;
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new DOMException('Game start was cancelled', 'AbortError');
}

/**
 * Composition root. It wires the renderer, physics, input, loop and scene together, and owns
 * their disposal. Gameplay and narrative logic do not live here.
 */
export class Game {
  private readonly rendererHandle: RendererHandle;
  private readonly physics: PhysicsWorld;
  private readonly sceneManager: SceneManager;
  private readonly input: InputManager;
  private readonly loop: GameLoop;
  private readonly assets: AssetCache;
  private readonly events: GameEventBus;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly resizeObserver: ResizeObserver;
  private readonly onStats: (stats: RuntimeStats) => void;
  private disposed = false;

  private frames = 0;
  private fixedSteps = 0;
  private frameTimeSum = 0;
  private lastFrameAt: number | null = null;
  private statsWindowStart = 0;

  private constructor(parts: {
    rendererHandle: RendererHandle;
    physics: PhysicsWorld;
    sceneManager: SceneManager;
    input: InputManager;
    loop: GameLoop;
    assets: AssetCache;
    events: GameEventBus;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    resizeObserver: ResizeObserver;
    onStats: (stats: RuntimeStats) => void;
  }) {
    this.rendererHandle = parts.rendererHandle;
    this.physics = parts.physics;
    this.sceneManager = parts.sceneManager;
    this.input = parts.input;
    this.loop = parts.loop;
    this.assets = parts.assets;
    this.events = parts.events;
    this.scene = parts.scene;
    this.camera = parts.camera;
    this.resizeObserver = parts.resizeObserver;
    this.onStats = parts.onStats;
    this.statsWindowStart = performance.now();
  }

  /** Builds the engine and loads the development scene. Input stays off until `enableInput`. */
  static async create(options: GameOptions): Promise<Game> {
    const physics = await PhysicsWorld.create();
    let rendererHandle: RendererHandle | null = null;
    let sceneManager: SceneManager | null = null;
    try {
      throwIfAborted(options.signal);
      const handle = createRenderer(options.canvas);
      rendererHandle = handle;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEGREES, 1, 0.1, 200);
      const events = createEventBus<GameEvents>();
      const assets = new AssetCache();
      const context: SceneContext = { scene, camera, physics, assets, events };
      sceneManager = new SceneManager(context);

      const input = new InputManager(DEFAULT_INPUT_BINDINGS, options.canvas);
      const loopHolder: { game: Game | null } = { game: null };
      const loop = new GameLoop({
        fixedUpdate: (dt) => {
          loopHolder.game?.fixedUpdate(dt);
        },
        render: (alpha) => {
          loopHolder.game?.render(alpha);
        },
      });

      await sceneManager.activate(new DevTestScene());
      throwIfAborted(options.signal);

      const resizeObserver = new ResizeObserver(() => {
        resizeRenderer(handle, camera, options.container);
      });
      resizeObserver.observe(options.container);
      resizeRenderer(handle, camera, options.container);

      const game = new Game({
        rendererHandle: handle,
        physics,
        sceneManager,
        input,
        loop,
        assets,
        events,
        scene,
        camera,
        resizeObserver,
        onStats: options.onStats,
      });
      loopHolder.game = game;
      return game;
    } catch (error) {
      sceneManager?.dispose();
      rendererHandle?.dispose();
      physics.dispose();
      throw error;
    }
  }

  start(): void {
    this.assertAlive();
    this.loop.start();
  }

  enableInput(): void {
    this.assertAlive();
    this.input.enable();
  }

  /** Virtual stick from the touch overlay. Values take effect on the next fixed step. */
  setTouchStick(x: number, y: number): void {
    this.input.setTouchStick(x, y);
  }

  /** Run hold from the touch overlay. */
  setTouchRun(running: boolean): void {
    this.input.setTouchRun(running);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loop.stop();
    this.input.disable();
    this.resizeObserver.disconnect();
    this.sceneManager.dispose();
    this.assets.clear();
    this.physics.dispose();
    this.rendererHandle.dispose();
    this.events.clear();
  }

  private fixedUpdate(dt: number): void {
    if (this.disposed) return;
    const input = this.input.consume();
    this.sceneManager.fixedUpdate(dt, input);
    this.physics.step();
    this.fixedSteps += 1;
  }

  private render(alpha: number): void {
    if (this.disposed) return;
    this.sceneManager.frameUpdate(alpha);
    this.rendererHandle.renderer.render(this.scene, this.camera);
    this.recordFrame();
  }

  private recordFrame(): void {
    const now = performance.now();
    this.frames += 1;
    if (this.lastFrameAt !== null) this.frameTimeSum += now - this.lastFrameAt;
    this.lastFrameAt = now;

    const elapsed = now - this.statsWindowStart;
    if (elapsed < STATS_INTERVAL_MS) return;

    const seconds = elapsed / 1000;
    const info = this.rendererHandle.renderer.info;
    const sceneDebug = this.sceneManager.debugInfo();
    this.onStats({
      sceneId: this.sceneManager.activeSceneId ?? 'none',
      fps: this.frames / seconds,
      frameMs: this.frames > 1 ? this.frameTimeSum / (this.frames - 1) : 0,
      fixedStepsPerSecond: this.fixedSteps / seconds,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      playerPosition: sceneDebug?.playerPosition ?? null,
      grounded: sceneDebug?.grounded ?? null,
      cameraYawDeg: sceneDebug?.cameraYawDeg ?? null,
      cameraPitchDeg: sceneDebug?.cameraPitchDeg ?? null,
      cameraDistance: sceneDebug?.cameraDistance ?? null,
    });
    this.frames = 0;
    this.fixedSteps = 0;
    this.frameTimeSum = 0;
    this.lastFrameAt = now;
    this.statsWindowStart = now;
  }

  private assertAlive(): void {
    if (this.disposed) throw new Error('Game used after dispose');
  }
}

function resizeRenderer(
  handle: RendererHandle,
  camera: THREE.PerspectiveCamera,
  container: HTMLElement,
): void {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (width === 0 || height === 0) return;
  handle.resize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
