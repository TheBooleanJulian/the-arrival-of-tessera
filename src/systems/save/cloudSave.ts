import type { GameSave, SaveSlotId } from './saveSchema';

export class CloudSaveUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudSaveUnavailableError';
  }
}

export type CloudSaveStatus =
  { state: 'not-configured' } | { state: 'signed-out' } | { state: 'signed-in' };

/**
 * Boundary for optional cloud saves (Supabase + Google sign-in). Not implemented yet.
 * Until a real adapter is verified, the game reports cloud saves as not configured. It never
 * pretends to back up progress.
 */
export interface CloudSaveAdapter {
  status(): CloudSaveStatus;
  fetchLatest(slotId: SaveSlotId): Promise<GameSave | null>;
  upload(save: GameSave): Promise<void>;
}

const NOT_CONFIGURED = 'Cloud saves are not configured in this build';

export const notConfiguredCloudSave: CloudSaveAdapter = {
  status: () => ({ state: 'not-configured' }),
  fetchLatest: () => Promise.reject(new CloudSaveUnavailableError(NOT_CONFIGURED)),
  upload: () => Promise.reject(new CloudSaveUnavailableError(NOT_CONFIGURED)),
};
