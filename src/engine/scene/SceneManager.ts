import type * as THREE from 'three';
import type { GameEventBus } from '@/shared/events/gameEvents';
import type { AssetCache } from '../assets/AssetCache';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { InputState } from '../input/InputManager';

export interface SceneContext {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly physics: PhysicsWorld;
  readonly assets: AssetCache;
  readonly events: GameEventBus;
}

export interface SceneDebugInfo {
  playerPosition: { x: number; y: number; z: number } | null;
  grounded: boolean | null;
  cameraYawDeg: number | null;
  cameraPitchDeg: number | null;
  cameraDistance: number | null;
}

/**
 * A scene owns its objects, colliders and controllers. `unload` must also clean up a partly
 * loaded scene, because a load can be superseded before it finishes.
 */
export interface SceneModule {
  readonly id: string;
  load(context: SceneContext, signal: AbortSignal): Promise<void>;
  /** Simulation step. Runs on the fixed timestep, before the physics step. */
  fixedUpdate(dt: number, input: InputState): void;
  /** Per-frame visual work, such as interpolated placement and the camera. `alpha` is 0–1 between steps. */
  frameUpdate(alpha: number): void;
  unload(): void;
  debugInfo?(): SceneDebugInfo;
}

/**
 * Activates one scene at a time. Starting a new scene cancels a load still in progress, and the
 * previous scene is unloaded only after the new one has loaded.
 */
export class SceneManager {
  private active: SceneModule | null = null;
  private pending: { module: SceneModule; controller: AbortController } | null = null;
  private readonly context: SceneContext;

  constructor(context: SceneContext) {
    this.context = context;
  }

  get activeSceneId(): string | null {
    return this.active?.id ?? null;
  }

  async activate(module: SceneModule): Promise<void> {
    this.pending?.controller.abort();
    const controller = new AbortController();
    this.pending = { module, controller };

    try {
      await module.load(this.context, controller.signal);
    } catch (error) {
      module.unload();
      if (this.pending?.module === module) this.pending = null;
      if (!controller.signal.aborted) {
        const message = error instanceof Error ? error.message : String(error);
        this.context.events.emit('scene.failed', { sceneId: module.id, message });
      }
      throw error;
    }

    if (controller.signal.aborted) {
      module.unload();
      return;
    }

    this.pending = null;
    this.unloadActive();
    this.active = module;
    this.context.events.emit('scene.loaded', { sceneId: module.id });
  }

  fixedUpdate(dt: number, input: InputState): void {
    this.active?.fixedUpdate(dt, input);
  }

  frameUpdate(alpha: number): void {
    this.active?.frameUpdate(alpha);
  }

  debugInfo(): SceneDebugInfo | null {
    return this.active?.debugInfo?.() ?? null;
  }

  dispose(): void {
    this.pending?.controller.abort();
    if (this.pending) {
      this.pending.module.unload();
      this.pending = null;
    }
    this.unloadActive();
  }

  private unloadActive(): void {
    if (!this.active) return;
    const id = this.active.id;
    this.active.unload();
    this.active = null;
    this.context.events.emit('scene.unloaded', { sceneId: id });
  }
}
