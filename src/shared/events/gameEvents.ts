import type { EventBus } from './eventBus';
import type { MissionEvent } from '@/narrative/missions/missionLogic';

/** Events published by the engine and gameplay systems. */
export interface GameEvents extends Record<string, unknown> {
  'scene.loaded': { sceneId: string };
  'scene.unloaded': { sceneId: string };
  'scene.failed': { sceneId: string; message: string };
  'narrative.mission-event': { event: MissionEvent };
}

export type GameEventBus = EventBus<GameEvents>;
