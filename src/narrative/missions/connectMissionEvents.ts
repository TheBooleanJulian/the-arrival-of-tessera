import type { EventBus } from '@/shared/events/eventBus';
import type { GameEvents } from '@/shared/events/gameEvents';
import type { Mission } from '@/data/schemas/mission';
import type { MissionEvent } from './missionLogic';

/** Connects engine/gameplay mission events to a mission-state handler. */
export function connectMissionEvents(
  events: EventBus<GameEvents>,
  missions: readonly Mission[],
  handle: (event: MissionEvent, missions: readonly Mission[]) => void,
): () => void {
  return events.on('narrative.mission-event', ({ event }) => handle(event, missions));
}
