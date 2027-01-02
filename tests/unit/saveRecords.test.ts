import { describe, expect, it } from 'vitest';
import changelog from '../../CHANGELOG.md?raw';
import packageText from '../../package.json?raw';
import { createNewGameSave } from '@/systems/save/newGame';
import { buildSave, type BuildSaveInput } from '@/systems/save/saveBuilder';
import { GameSaveSchema, type GameSave } from '@/systems/save/saveSchema';
import { migrateSaveToCurrent, SaveFormatError } from '@/systems/save/migrations';
import {
  chooseNewGameSlot,
  listSlots,
  pickLatestSave,
  type SlotListing,
} from '@/systems/save/saveService';
import type { SaveStore } from '@/systems/save/indexedDbSaveStore';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';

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

/** A version 1 save as written by the first build: no missions or photos, and photo ids only. */
function v1Raw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const current = newSave('save-v1', 'slot-1');
  const { missions: _missions, photos: _photos, ...rest } = current;
  void _missions;
  void _photos;
  return {
    ...rest,
    schemaVersion: 1,
    progression: {
      chapterId: 'prologue',
      activeMissionIds: ['dev-mission-a'],
      completedMissionIds: ['dev-mission-b'],
    },
    photographIds: [],
    ...overrides,
  };
}

describe('save migration from version 1', () => {
  it('derives mission progress from the version 1 id lists and adds no photos', () => {
    const save = migrateSaveToCurrent(v1Raw());
    expect(save.schemaVersion).toBe(2);
    expect(save.missions).toEqual({
      'dev-mission-a': { status: 'active', completedObjectiveIds: [] },
      'dev-mission-b': { status: 'completed', completedObjectiveIds: [] },
    });
    expect(save.photos).toEqual([]);
    expect(save.progression.activeMissionIds).toEqual(['dev-mission-a']);
  });

  it('refuses a version 1 save that lists photographs it cannot turn into records', () => {
    expect(() => migrateSaveToCurrent(v1Raw({ photographIds: ['photo-old'] }))).toThrow(
      SaveFormatError,
    );
    expect(() => migrateSaveToCurrent(v1Raw({ photographIds: ['photo-old'] }))).toThrow(
      /cannot be migrated/,
    );
  });
});

describe('save builder', () => {
  const narrative: NarrativeSnapshot = {
    flags: { 'dev.asked-about-test': true },
    missions: {
      'dev-mission-a': { status: 'completed', completedObjectiveIds: ['o1'] },
      'dev-mission-b': { status: 'active', completedObjectiveIds: [] },
    },
    discoveredEvidenceIds: ['dev-instrument-reading'],
    photos: [
      { id: 'photo-1', evidenceId: 'dev-instrument-reading', takenAt: '2027-01-02T09:30:00.000Z' },
    ],
  };

  function input(overrides: Partial<BuildSaveInput> = {}): BuildSaveInput {
    return {
      previous: null,
      slotId: 'slot-1',
      gameVersion: '0.3.0',
      now: NOW,
      newSaveId: () => 'save-new',
      presentation: 'male',
      position: [1, 0.9, -2],
      chapterId: 'act-1',
      narrative,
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
    expect(save.narrativeFlags).toEqual({ 'dev.asked-about-test': true });
    expect(save.discoveredEvidenceIds).toEqual(['dev-instrument-reading']);
    expect(save.photos).toHaveLength(1);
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

describe('release notes', () => {
  it('has a CHANGELOG entry for the version in package.json', () => {
    const packageVersion = (JSON.parse(packageText) as { version: string }).version;
    const newest = /^## (\d+\.\d+\.\d+)/m.exec(changelog)?.[1];
    expect(newest).toBe(packageVersion);
  });
});
