import type { GameSave } from './saveSchema';

/**
 * How a local and a cloud copy of the same slot relate.
 * - same: identical revision and timestamp.
 * - local-newer / remote-newer: same save, one side has later revisions. Safe to offer an update.
 * - diverged: different saves or unprovable order. The player must choose. Never overwrite silently.
 */
export type SaveComparison = 'same' | 'local-newer' | 'remote-newer' | 'diverged';

export function compareSaveVersions(local: GameSave, remote: GameSave): SaveComparison {
  if (local.saveId !== remote.saveId) return 'diverged';
  if (local.revision === remote.revision) {
    return local.updatedAt === remote.updatedAt ? 'same' : 'diverged';
  }
  return local.revision > remote.revision ? 'local-newer' : 'remote-newer';
}
