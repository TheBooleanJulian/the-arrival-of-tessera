import type { GameSave } from './saveSchema';
import type { WorldStateSnapshot } from '@/world/state/worldStateStore';
import { completeDistrictState } from '@/world/state/worldStateStore';

/** Copies relationship and district state into a save without mutating either input. */
export function withWorldState(save: GameSave, world: WorldStateSnapshot): GameSave {
  return {
    ...save,
    relationships: Object.fromEntries(
      Object.entries(world.relationships).map(([id, state]) => [
        id,
        {
          trust: state.trust,
          respect: state.respect,
          cooperation: state.cooperation,
          closeness: state.closeness,
        },
      ]),
    ),
    districtStates: world.districtStates,
  };
}

/** Restores the world-state slice from a validated save. */
export function worldStateFromSave(save: GameSave): WorldStateSnapshot {
  const relationships = Object.fromEntries(
    Object.entries(save.relationships).map(([id, values]) => [
      id,
      {
        trust: typeof values['trust'] === 'number' ? values['trust'] : 0,
        respect: typeof values['respect'] === 'number' ? values['respect'] : 0,
        cooperation: typeof values['cooperation'] === 'number' ? values['cooperation'] : 0,
        closeness: typeof values['closeness'] === 'number' ? values['closeness'] : 0,
      },
    ]),
  );
  return {
    relationships,
    districtStates: completeDistrictState(save.districtStates),
  };
}
