import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import { buildSave, type BuildSaveInput } from '@/systems/save/saveBuilder';
import { GameSaveSchema, type GameSave } from '@/systems/save/saveSchema';
import {
  chooseNewGameSlot,
  listSlots,
  pickLatestSave,
  type SlotListing,
} from '@/systems/save/saveService';
import type { SaveStore } from '@/systems/save/indexedDbSaveStore';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import { TEST_SCENE_SPAWN } from '@/world/environment/DevTestScene';

const NOW = new Date('2027-01-02T10:00:00.000Z');

function newSave(saveId: string, slotId: GameSave['slotId'], at: Date = NOW): GameSave {
  return createNewGameSave({
    saveId,
    slotId,
    presentation: 'female',
    gameVersion: '0.3.0',
    now: at,
  });
}

describe('save builder', () => {
  const narrative: NarrativeSnapshot = {
    flags: { 'dev.asked-about-test': true },
    missions: {
      'dev-mission-a': { status: 'completed', completedObjectiveIds: ['o1'] },
      'dev-mission-b': { status: 'active', completedObjectiveIds: [] },
    },
    discoveredEvidenceIds: ['dev-instrument-reading'],
  };

  function input(overrides: Partial<BuildSaveInput> = {}): BuildSaveInput {
    return {
      active: newSave('active', 'slot-3'),
      previous: null,
      slotId: 'slot-1',
      gameVersion: '0.3.0',
      now: NOW,
      newSaveId: () => 'save-new',
      presentation: 'male',
      position: [1, 0.9, -2],
      chapterId: 'act-1',
      narrative,
      photographIds: ['photo-1'],
      ...overrides,
    };
  }

  it('writes a new save with the current state, and derives the mission lists', () => {
    const save = buildSave(input());
    expect(GameSaveSchema.safeParse(save).success).toBe(true);
    expect(save.saveId).toBe('save-new');
    expect(save.revision).toBe(0);
    expect(save.slotId).toBe('slot-1');
    expect(save.player.presentation).toBe('male');
    expect(save.player.position).toEqual([1, 0.9, -2]);
    expect(save.progression).toEqual({
      chapterId: 'act-1',
      completedMissionIds: ['dev-mission-a'],
      activeMissionIds: ['dev-mission-b'],
    });
    expect(save.missionProgress['dev-mission-a']?.status).toBe('completed');
    expect(save.narrativeFlags).toEqual({ 'dev.asked-about-test': true });
    expect(save.discoveredEvidenceIds).toEqual(['dev-instrument-reading']);
    expect(save.photographIds).toEqual(['photo-1']);
    expect(save.createdAt).toBe(NOW.toISOString());
  });

  it('overwrites an occupied slot as the same save, with the revision moved on', () => {
    const first = buildSave(input());
    let calls = 0;
    const later = new Date('2027-01-02T11:00:00.000Z');
    const second = buildSave(
      input({
        previous: first,
        now: later,
        position: [4, 0.9, 4],
        photographIds: ['photo-1', 'photo-2'],
        newSaveId: () => {
          calls += 1;
          return 'should-not-be-used';
        },
      }),
    );
    expect(calls).toBe(0);
    expect(second.saveId).toBe('save-new');
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.updatedAt).toBe(later.toISOString());
    expect(second.revision).toBe(first.revision + 1);
    expect(second.player.position).toEqual([4, 0.9, 4]);
    expect(second.photographIds).toEqual(['photo-1', 'photo-2']);
  });
});

describe('save builder with a different playthrough in the destination slot', () => {
  it('takes gameplay fields from the active save, and identity and revision from the slot', () => {
    const active: GameSave = {
      ...newSave('active', 'slot-1'),
      accountId: 'account-active',
      revision: 9,
      relationships: { 'mei-tan': { trust: 3 } },
      settings: { subtitles: true },
    };
    active.player.locationId = 'active-location';
    active.districtStates.eastbank = { ...active.districtStates.eastbank, adoption: 72 };
    const created = new Date('2027-01-01T00:00:00.000Z');
    const previous: GameSave = {
      ...newSave('stored', 'slot-2', created),
      revision: 4,
      relationships: { 'someone-else': { trust: -5 } },
      settings: { subtitles: false },
    };
    previous.player.locationId = 'stored-location';

    const next = buildSave({
      active,
      previous,
      slotId: 'slot-2',
      gameVersion: '0.3.0',
      now: NOW,
      newSaveId: () => 'unused',
      presentation: 'female',
      position: [0, 1, 0],
      chapterId: 'prologue',
      narrative: { flags: {}, missions: {}, discoveredEvidenceIds: [] },
      photographIds: [],
    });

    expect(next.relationships).toEqual(active.relationships);
    expect(next.districtStates).toEqual(active.districtStates);
    expect(next.settings).toEqual(active.settings);
    expect(next.player.locationId).toBe('active-location');
    expect(next.saveId).toBe('stored');
    expect(next.slotId).toBe('slot-2');
    expect(next.accountId).toBeNull();
    expect(next.createdAt).toBe(created.toISOString());
    expect(next.revision).toBe(5);
  });
});

describe('new game start', () => {
  it('starts where the test scene spawns the player', () => {
    expect(newSave('a', 'slot-1').player.position).toEqual([...TEST_SCENE_SPAWN]);
  });
});

describe('save service', () => {
  it('picks the most recently written save, breaking ties by revision', () => {
    const older = newSave('older', 'slot-1', new Date('2027-01-01T09:00:00.000Z'));
    const newer = newSave('newer', 'slot-2', NOW);
    const sameTimeHigherRevision = { ...newer, saveId: 'tie', revision: 7 };
    expect(pickLatestSave([older, newer])?.saveId).toBe('newer');
    expect(pickLatestSave([newer, sameTimeHigherRevision])?.saveId).toBe('tie');
    expect(pickLatestSave([])).toBeNull();
  });

  it('chooses the first free manual slot, then autosave when all three are taken', () => {
    const listing = (slotId: SlotListing['slotId'], save: GameSave | null): SlotListing => ({
      slotId,
      save,
      error: null,
    });
    expect(chooseNewGameSlot([])).toBe('slot-1');
    expect(chooseNewGameSlot([listing('slot-1', newSave('a', 'slot-1'))])).toBe('slot-2');
    expect(chooseNewGameSlot([listing('slot-1', null)])).toBe('slot-1');
    const full = [
      listing('slot-1', newSave('a', 'slot-1')),
      listing('slot-2', newSave('b', 'slot-2')),
      listing('slot-3', newSave('c', 'slot-3')),
    ];
    expect(chooseNewGameSlot(full)).toBe('autosave');
  });

  it('never chooses a damaged slot for a new game', () => {
    const damaged: SlotListing = { slotId: 'slot-1', save: null, error: 'corrupt record' };
    expect(chooseNewGameSlot([damaged])).toBe('slot-2');
    expect(
      chooseNewGameSlot([
        damaged,
        { ...damaged, slotId: 'slot-2' },
        { ...damaged, slotId: 'slot-3' },
      ]),
    ).toBe('autosave');
  });

  it('reports a damaged slot as an error without hiding the other slots', async () => {
    const save = newSave('a', 'slot-1');
    const store: SaveStore = {
      load: (slotId) => {
        if (slotId === 'slot-2') return Promise.reject(new Error('corrupt record'));
        return Promise.resolve(slotId === 'slot-1' ? save : null);
      },
      write: () => Promise.resolve(),
      loadBackup: () => Promise.resolve(null),
      remove: () => Promise.resolve(),
      close: () => undefined,
    };
    const listings = await listSlots(store);
    expect(listings.map((listing) => listing.slotId)).toEqual([
      'slot-1',
      'slot-2',
      'slot-3',
      'autosave',
    ]);
    expect(listings[0]?.save?.saveId).toBe('a');
    expect(listings[1]).toEqual({ slotId: 'slot-2', save: null, error: 'corrupt record' });
    expect(listings[2]).toEqual({ slotId: 'slot-3', save: null, error: null });
  });
});
