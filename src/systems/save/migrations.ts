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

/** Version 1 is the first persisted format, so there are no migrations yet. Add them here in order. */
export const SAVE_MIGRATIONS: readonly SaveMigration[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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
