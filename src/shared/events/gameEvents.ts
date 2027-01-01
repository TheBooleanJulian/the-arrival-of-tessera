import type { EventBus } from './eventBus';

/** Events published by the engine. Gameplay and narrative code add their own events here as they are built. */
export interface GameEvents extends Record<string, unknown> {
  'scene.loaded': { sceneId: string };
  'scene.unloaded': { sceneId: string };
  'scene.failed': { sceneId: string; message: string };
}

export type GameEventBus = EventBus<GameEvents>;
