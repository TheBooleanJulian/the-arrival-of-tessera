import * as THREE from 'three';
import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { MISSIONS } from '@/data/content/missions';
import { EVIDENCE } from '@/data/content/evidence';
import { AssetCache } from '@/engine/assets/AssetCache';
import { GameLoop } from '@/engine/loop/GameLoop';
import { InputManager } from '@/engine/input/InputManager';
import { PhysicsWorld } from '@/engine/physics/PhysicsWorld';
import { createRenderer, type RendererHandle } from '@/engine/renderer/createRenderer';
import { SceneManager, type SceneContext } from '@/engine/scene/SceneManager';
import { createEventBus } from '@/shared/events/eventBus';
import type { GameEventBus, GameEvents } from '@/shared/events/gameEvents';
import { connectMissionEvents } from '@/narrative/missions/connectMissionEvents';
import { buildMissionJournal, type MissionJournalEntry } from '@/narrative/missions/missionJournal';
import { createMissionProgress } from '@/narrative/missions/missionLogic';
import { useNarrativeStore } from '@/narrative/state/narrativeStore';
import { IndexedDbPhotoMediaRepository } from '@/gameplay/photography/PhotoMediaRepository';
import { capturePhoto } from '@/gameplay/photography/capturePhoto';
import { openSaveStore, type SaveStore } from '@/systems/save/indexedDbSaveStore';
import { createNewGameSave } from '@/systems/save/newGame';
import {
  withNarrativeSnapshot,
  narrativeSnapshotFromSave,
} from '@/systems/save/narrativeSaveAdapter';
import type { GameSave } from '@/systems/save/saveSchema';
import { EastbankGreyboxScene } from '@/world/environment/EastbankGreyboxScene';
import type { RuntimeStats } from './runtimeStats';

const STATS_INTERVAL_MS = 250;
const CAMERA_FOV_DEGREES = 60;

export interface GameOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  signal: AbortSignal;
  onStats: (stats: RuntimeStats) => void;
  onPrompt: (prompt: string | null) => void;
  onDialogue: (message: string | null) => void;
  onMissionJournal: (entries: MissionJournalEntry[]) => void;
  onNotice: (message: string) => void;
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw new DOMException('Game start was cancelled', 'AbortError');
}

/** Composition root for the Eastbank proof-of-concept runtime. */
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
  private readonly disconnectMissionEvents: () => void;
  private readonly saveStore: SaveStore | null;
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
    disconnectMissionEvents: () => void;
    saveStore: SaveStore | null;
  }) {
    Object.assign(this, parts);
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
    this.disconnectMissionEvents = parts.disconnectMissionEvents;
    this.saveStore = parts.saveStore;
    this.statsWindowStart = performance.now();
  }

  static async create(options: GameOptions): Promise<Game> {
    const physics = await PhysicsWorld.create();
    let rendererHandle: RendererHandle | null = null;
    let sceneManager: SceneManager | null = null;
    let disconnectMissionEvents: (() => void) | null = null;
    let saveStore: SaveStore | null = null;
    let currentSave: GameSave | null = null;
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

      try {
        saveStore = await openSaveStore();
        currentSave = await saveStore.load('slot-1');
        if (currentSave)
          useNarrativeStore.getState().replace(narrativeSnapshotFromSave(currentSave));
      } catch (error) {
        options.onNotice(
          'Local save unavailable: ' + (error instanceof Error ? error.message : String(error)),
        );
        saveStore?.close();
        saveStore = null;
      }
      if (!currentSave) {
        currentSave = createNewGameSave({
          saveId: crypto.randomUUID(),
          slotId: 'slot-1',
          presentation: 'male',
          gameVersion: '0.1.0',
          now: new Date(),
        });
        useNarrativeStore
          .getState()
          .replace({
            flags: {},
            missions: createMissionProgress(MISSIONS),
            discoveredEvidenceIds: [],
          });
      }
      useNarrativeStore.getState().advanceMissions(MISSIONS);
      let saveQueue = Promise.resolve();
      const persist = () => {
        if (!saveStore || !currentSave) return;
        const playerPosition = sceneManager?.debugInfo()?.playerPosition;
        const updated = {
          ...currentSave,
          revision: currentSave.revision + 1,
          updatedAt: new Date().toISOString(),
          player: playerPosition
            ? {
                ...currentSave.player,
                districtId: 'eastbank' as const,
                locationId: 'eastbank-greybox',
                position: [playerPosition.x, playerPosition.y, playerPosition.z] as [
                  number,
                  number,
                  number,
                ],
              }
            : currentSave.player,
        };
        currentSave = withNarrativeSnapshot(updated, useNarrativeStore.getState());
        const nextSave = currentSave;
        saveQueue = saveQueue
          .then(() => saveStore!.write(nextSave))
          .catch((error: unknown) => {
            options.onNotice(
              'Save failed: ' + (error instanceof Error ? error.message : String(error)),
            );
          });
      };
      const notifyNarrative = () => {
        options.onMissionJournal(
          buildMissionJournal(MISSIONS, useNarrativeStore.getState().missions),
        );
        persist();
      };
      notifyNarrative();
      disconnectMissionEvents = connectMissionEvents(events, MISSIONS, (event, missions) => {
        useNarrativeStore.getState().handleMissionEvent(event, missions);
        notifyNarrative();
      });

      const input = new InputManager(DEFAULT_INPUT_BINDINGS, options.canvas);
      const loopHolder: { game: Game | null } = { game: null };
      const loop = new GameLoop({
        fixedUpdate: (dt) => loopHolder.game?.fixedUpdate(dt),
        render: (alpha) => loopHolder.game?.render(alpha),
      });
      const media = new IndexedDbPhotoMediaRepository();
      await sceneManager.activate(
        new EastbankGreyboxScene({
          onPrompt: options.onPrompt,
          onDialogue: options.onDialogue,
          spawn: currentSave.player.position,
          onPhoto: async (subjectId, observation) => {
            try {
              const record = await capturePhoto({
                id: crypto.randomUUID(),
                source: 'phone',
                districtId: 'eastbank',
                locationId: 'eastbank',
                subjectId,
                observation,
                canvas: handle.renderer.domElement,
                media,
                events,
              });
              const evidence = EVIDENCE.find((entry) => entry.subjectId === subjectId);
              if (evidence) useNarrativeStore.getState().discoverEvidence(evidence.id);
              if (currentSave)
                currentSave = {
                  ...currentSave,
                  photographIds: [...new Set([...currentSave.photographIds, record.id])],
                };
              notifyNarrative();
              options.onNotice('Photograph saved: ' + subjectId.replaceAll('-', ' '));
              return true;
            } catch (error) {
              options.onNotice(
                'Photo capture failed: ' + (error instanceof Error ? error.message : String(error)),
              );
              return false;
            }
          },
        }),
      );
      throwIfAborted(options.signal);

      const resizeObserver = new ResizeObserver(() =>
        resizeRenderer(handle, camera, options.container),
      );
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
        disconnectMissionEvents,
        saveStore,
      });
      loopHolder.game = game;
      return game;
    } catch (error) {
      disconnectMissionEvents?.();
      saveStore?.close();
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
  setTouchStick(x: number, y: number): void {
    this.input.setTouchStick(x, y);
  }
  setTouchRun(running: boolean): void {
    this.input.setTouchRun(running);
  }
  setTouchInteract(interacting: boolean): void {
    this.input.setTouchInteract(interacting);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loop.stop();
    this.input.disable();
    this.resizeObserver.disconnect();
    this.disconnectMissionEvents();
    this.sceneManager.dispose();
    this.assets.clear();
    this.saveStore?.close();
    this.physics.dispose();
    this.rendererHandle.dispose();
    this.events.clear();
  }

  private fixedUpdate(dt: number): void {
    if (this.disposed) return;
    this.sceneManager.fixedUpdate(dt, this.input.consume());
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
