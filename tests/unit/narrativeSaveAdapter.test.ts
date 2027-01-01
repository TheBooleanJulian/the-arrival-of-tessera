import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import {
  narrativeSnapshotFromSave,
  withNarrativeSnapshot,
} from '@/systems/save/narrativeSaveAdapter';

const save = createNewGameSave({
  saveId: 'mission-save',
  slotId: 'slot-1',
  presentation: 'male',
  gameVersion: '0.1.0',
  now: new Date('2027-01-02T00:00:00.000Z'),
});

describe('narrative save adapter', () => {
  it('round-trips flags, mission objective progress and discovered evidence', () => {
    const snapshot = {
      flags: { 'mission.proof-of-change.started': true },
      missions: {
        'proof-of-change': {
          status: 'active' as const,
          completedObjectiveIds: ['meet-resident'],
        },
        'first-photo': {
          status: 'completed' as const,
          completedObjectiveIds: ['capture'],
        },
      },
      discoveredEvidenceIds: ['eastbank-old-photo'],
    };
    const persisted = withNarrativeSnapshot(save, snapshot);

    expect(persisted.progression.activeMissionIds).toEqual(['proof-of-change']);
    expect(persisted.progression.completedMissionIds).toEqual(['first-photo']);
    expect(narrativeSnapshotFromSave(persisted)).toEqual(snapshot);
  });

  it('does not mutate the original save or narrative snapshot', () => {
    const snapshot = {
      flags: {},
      missions: {},
      discoveredEvidenceIds: [],
    };
    const persisted = withNarrativeSnapshot(save, snapshot);
    expect(save.missionProgress).toEqual({});
    expect(snapshot.missions).toEqual({});
    expect(persisted).not.toBe(save);
  });
});
