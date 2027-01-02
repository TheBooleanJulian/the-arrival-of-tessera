import { CURRENT_SAVE_SCHEMA_VERSION, GameSaveSchema, type GameSave } from './saveSchema';

export class SaveFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveFormatError';
  }
}

export interface SaveMigration {
  readonly from: number;
  readonly to: number;
  migrate(raw: Record<string, unknown>): Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * v1 → v2: adds `missions` (from the v1 active/completed id lists, without objective detail that
 * v1 never stored) and `photos` (v1 stored only photograph ids and had no way to take a photo, so
 * a v1 save that lists ids cannot be upgraded without losing them and is refused instead).
 */
const migrateV1ToV2: SaveMigration = {
  from: 1,
  to: 2,
  migrate(raw) {
    const { photographIds, ...rest } = raw;
    if (Array.isArray(photographIds) && photographIds.length > 0) {
      throw new SaveFormatError(
        'Save schema v1 lists photographs without records; it cannot be migrated without losing them',
      );
    }
    const progression = isRecord(rest['progression']) ? rest['progression'] : {};
    const completed = Array.isArray(progression['completedMissionIds'])
      ? progression['completedMissionIds']
      : [];
    const active = Array.isArray(progression['activeMissionIds'])
      ? progression['activeMissionIds']
      : [];
    const missions: Record<string, { status: 'active' | 'completed'; completedObjectiveIds: [] }> =
      {};
    for (const id of active) {
      if (typeof id === 'string') missions[id] = { status: 'active', completedObjectiveIds: [] };
    }
    for (const id of completed) {
      if (typeof id === 'string') missions[id] = { status: 'completed', completedObjectiveIds: [] };
    }
    return { ...rest, schemaVersion: 2, missions, photos: [] };
  },
};

/** Migrations run in order, one schema version at a time. */
export const SAVE_MIGRATIONS: readonly SaveMigration[] = [migrateV1ToV2];

/**
 * Upgrades raw data one version at a time, then validates the result against the current schema.
 * Unknown, newer or corrupt data throws SaveFormatError. Nothing is silently discarded.
 */
export function migrateSaveToCurrent(
  raw: unknown,
  migrations: readonly SaveMigration[] = SAVE_MIGRATIONS,
  target: number = CURRENT_SAVE_SCHEMA_VERSION,
): GameSave {
  if (!isRecord(raw)) {
    throw new SaveFormatError('Save data is not an object');
  }
  const rawVersion = raw['schemaVersion'];
  if (typeof rawVersion !== 'number' || !Number.isInteger(rawVersion)) {
    throw new SaveFormatError('Save data has no valid schemaVersion');
  }
  let version: number = rawVersion;
  if (version > target) {
    throw new SaveFormatError(`Save schema v${version} is newer than this build (v${target})`);
  }

  let current: Record<string, unknown> = raw;
  while (version < target) {
    const step = migrations.find((candidate) => candidate.from === version);
    if (!step) {
      throw new SaveFormatError(`No migration from save schema v${version}`);
    }
    if (step.to <= version) {
      throw new SaveFormatError(`Migration from v${version} does not move forward`);
    }
    current = step.migrate(current);
    version = step.to;
  }

  const parsed = GameSaveSchema.safeParse(current);
  if (!parsed.success) {
    throw new SaveFormatError(`Save data failed validation: ${parsed.error.issues[0]?.message}`);
  }
  return parsed.data;
}
