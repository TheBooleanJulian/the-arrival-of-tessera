import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  GameSaveSchema,
  type GameSave,
} from '@/systems/save/saveSchema';
import {
  migrateSaveToCurrent,
  SaveFormatError,
  type SaveMigration,
} from '@/systems/save/migrations';
import { compareSaveVersions } from '@/systems/save/saveCompare';
import { notConfiguredCloudSave, CloudSaveUnavailableError } from '@/systems/save/cloudSave';

const NOW = new Date('2027-01-01T09:00:00.000Z');

function sampleSave(overrides: Partial<GameSave> = {}): GameSave {
  return {
    ...createNewGameSave({
      saveId: 'save-a',
      slotId: 'slot-1',
      presentation: 'female',
      gameVersion: '0.1.0',
      now: NOW,
    }),
    ...overrides,
  };
}

describe('new game save', () => {
  it('creates a valid v3 save for either presentation, with Joey as the player', () => {
    const female = createNewGameSave({
      saveId: 's',
      slotId: 'slot-1',
      presentation: 'female',
      gameVersion: '0.1.0',
      now: NOW,
    });
    expect(female.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(female.player.name).toBe('Joey Tan');
    expect(female.player.presentation).toBe('female');
    expect(female.revision).toBe(0);
    expect(female.accountId).toBeNull();
    expect(GameSaveSchema.safeParse(female).success).toBe(true);

    const male = createNewGameSave({
      saveId: 's2',
      slotId: 'slot-2',
      presentation: 'male',
      gameVersion: '0.1.0',
      now: NOW,
    });
    expect(male.player.presentation).toBe('male');
  });

  it('records timestamps as ISO strings', () => {
    const save = sampleSave();
    expect(save.createdAt).toBe('2027-01-01T09:00:00.000Z');
    expect(save.updatedAt).toBe(save.createdAt);
  });
});

describe('save migration', () => {
  it('accepts the current version and returns validated data', () => {
    const save = sampleSave();
    expect(migrateSaveToCurrent(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it('rejects data that is not an object', () => {
    expect(() => migrateSaveToCurrent('not a save')).toThrow(SaveFormatError);
    expect(() => migrateSaveToCurrent(null)).toThrow(SaveFormatError);
  });

  it('rejects a save with no readable schema version', () => {
    expect(() => migrateSaveToCurrent({ schemaVersion: 'one' })).toThrow(SaveFormatError);
  });

  it('refuses a save written by a newer build instead of guessing', () => {
    const future = { ...sampleSave(), schemaVersion: CURRENT_SAVE_SCHEMA_VERSION + 1 };
    expect(() => migrateSaveToCurrent(future)).toThrow(/newer than this build/);
  });

  it('rejects structurally invalid data rather than silently repairing it', () => {
    const broken = { ...sampleSave(), player: { name: 'Someone Else' } };
    expect(() => migrateSaveToCurrent(broken)).toThrow(SaveFormatError);
  });

  it('migrates v1 saves through mission and research progress additions', () => {
    const current = sampleSave();
    const {
      missionProgress: _missionProgress,
      researchProgress: _researchProgress,
      photoCaptures: _photoCaptures,
      schemaVersion: _schemaVersion,
      ...legacyFields
    } = current;
    void _missionProgress;
    void _researchProgress;
    void _photoCaptures;
    void _schemaVersion;
    const legacy = { ...legacyFields, schemaVersion: 1 };
    expect(migrateSaveToCurrent(legacy)).toEqual(current);
  });

  it('runs a migration chain one version at a time', () => {
    const current = sampleSave();
    const {
      missionProgress: _missionProgress,
      researchProgress: _researchProgress,
      photoCaptures: _photoCaptures,
      schemaVersion: _schemaVersion,
      ...rest
    } = current;
    void _missionProgress;
    void _researchProgress;
    void _photoCaptures;
    void _schemaVersion;
    const legacy = { ...rest, schemaVersion: 0 };
    const chain: SaveMigration[] = [
      { from: 0, to: 1, migrate: (raw) => ({ ...raw, schemaVersion: 1 }) },
      { from: 1, to: 2, migrate: (raw) => ({ ...raw, schemaVersion: 2, missionProgress: {} }) },
      {
        from: 2,
        to: 3,
        migrate: (raw) => ({
          ...raw,
          schemaVersion: 3,
          researchProgress: {
            reviewedRecordIds: [],
            acceptedHypothesisIds: [],
            reachedCapabilityIds: [],
          },
        }),
      },
    ];
    expect(migrateSaveToCurrent(legacy, chain, 3)).toEqual(current);
  });

  it('reports a gap in the migration chain', () => {
    const legacy = { ...sampleSave(), schemaVersion: 0 };
    expect(() => migrateSaveToCurrent(legacy, [], 1)).toThrow(/No migration from save schema v0/);
  });
});

describe('save comparison', () => {
  it('treats identical saves as the same', () => {
    const save = sampleSave();
    expect(compareSaveVersions(save, save)).toBe('same');
  });

  it('prefers the higher revision of the same save', () => {
    const older = sampleSave({ revision: 2 });
    const newer = sampleSave({ revision: 5 });
    expect(compareSaveVersions(newer, older)).toBe('local-newer');
    expect(compareSaveVersions(older, newer)).toBe('remote-newer');
  });

  it('reports different saves as diverged, so the player chooses', () => {
    const local = sampleSave({ saveId: 'local-save', revision: 9 });
    const remote = sampleSave({ saveId: 'remote-save', revision: 1 });
    expect(compareSaveVersions(local, remote)).toBe('diverged');
  });
});

describe('cloud save boundary', () => {
  it('reports not configured and never pretends to back up progress', async () => {
    expect(notConfiguredCloudSave.status()).toEqual({ state: 'not-configured' });
    await expect(notConfiguredCloudSave.fetchLatest('slot-1')).rejects.toBeInstanceOf(
      CloudSaveUnavailableError,
    );
    await expect(notConfiguredCloudSave.upload(sampleSave())).rejects.toBeInstanceOf(
      CloudSaveUnavailableError,
    );
  });
});
