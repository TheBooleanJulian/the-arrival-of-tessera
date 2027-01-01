import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import { withWorldState, worldStateFromSave } from '@/systems/save/worldStateSaveAdapter';
import { EMPTY_WORLD_STATE } from '@/world/state/worldStateStore';

describe('world state save adapter', () => {
  it('round-trips relationship dimensions and all district values', () => {
    const save = createNewGameSave({
      saveId: 'world-save',
      slotId: 'slot-1',
      presentation: 'female',
      gameVersion: '0.1.0',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const world = {
      relationships: {
        'eastbank-resident': { trust: 15, respect: 10, cooperation: -5, closeness: 20 },
      },
      districtStates: {
        ...EMPTY_WORLD_STATE.districtStates,
        eastbank: { ...EMPTY_WORLD_STATE.districtStates.eastbank, publicTrust: 62 },
      },
    };
    const restored = worldStateFromSave(withWorldState(save, world));
    expect(restored).toEqual(world);
  });

  it('does not mutate the source save or world state', () => {
    const save = createNewGameSave({
      saveId: 'world-save-2',
      slotId: 'slot-2',
      presentation: 'male',
      gameVersion: '0.1.0',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const updated = withWorldState(save, EMPTY_WORLD_STATE);
    expect(save.relationships).toEqual({});
    expect(updated).not.toBe(save);
  });
});
