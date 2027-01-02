import { migrateSaveToCurrent, SaveFormatError } from './migrations';
import { GameSaveSchema, type GameSave, type SaveSlotId } from './saveSchema';

const DB_NAME = 'tessera-saves';
const DB_VERSION = 1;
const SLOT_STORE = 'slots';
const BACKUP_STORE = 'backups';

export class SaveStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveStoreUnavailableError';
  }
}

/** Thrown when a write is older than, or the same as, what is already stored. */
export class SaveConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveConflictError';
  }
}

export interface SaveStore {
  load(slotId: SaveSlotId): Promise<GameSave | null>;
  /** Writes a save and keeps the previous version as the slot's single rolling backup, atomically. */
  write(save: GameSave): Promise<void>;
  loadBackup(slotId: SaveSlotId): Promise<GameSave | null>;
  /** Deletes a slot and its rolling backup. Only called when the player asks to delete a save. */
  remove(slotId: SaveSlotId): Promise<void>;
  close(): void;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('IndexedDB request failed'));
    };
  });
}

function revisionOf(record: unknown): number {
  if (typeof record === 'object' && record !== null && 'revision' in record) {
    const revision = record.revision;
    if (typeof revision === 'number') return revision;
  }
  throw new SaveFormatError('Stored save has no readable revision');
}

class IndexedDbSaveStore implements SaveStore {
  constructor(private readonly db: IDBDatabase) {}

  async load(slotId: SaveSlotId): Promise<GameSave | null> {
    const transaction = this.db.transaction(SLOT_STORE, 'readonly');
    const record: unknown = await requestToPromise(transaction.objectStore(SLOT_STORE).get(slotId));
    return record === undefined ? null : migrateSaveToCurrent(record);
  }

  async loadBackup(slotId: SaveSlotId): Promise<GameSave | null> {
    const transaction = this.db.transaction(BACKUP_STORE, 'readonly');
    const record: unknown = await requestToPromise(
      transaction.objectStore(BACKUP_STORE).get(slotId),
    );
    return record === undefined ? null : migrateSaveToCurrent(record);
  }

  write(save: GameSave): Promise<void> {
    const parsed = GameSaveSchema.safeParse(save);
    if (!parsed.success) {
      return Promise.reject(parsed.error);
    }
    const validated = parsed.data;

    return new Promise<void>((resolve, reject) => {
      const transaction = this.db.transaction([SLOT_STORE, BACKUP_STORE], 'readwrite');
      const slots = transaction.objectStore(SLOT_STORE);
      const backups = transaction.objectStore(BACKUP_STORE);
      let failure: Error | null = null;

      const existingRequest = slots.get(validated.slotId);
      existingRequest.onsuccess = () => {
        const existing: unknown = existingRequest.result;
        if (existing !== undefined) {
          let storedRevision: number;
          try {
            storedRevision = revisionOf(existing);
          } catch (error) {
            failure = error instanceof Error ? error : new Error(String(error));
            transaction.abort();
            return;
          }
          if (storedRevision >= validated.revision) {
            failure = new SaveConflictError(
              `Stale write to ${validated.slotId}: stored revision ${storedRevision}, incoming ${validated.revision}`,
            );
            transaction.abort();
            return;
          }
          backups.put(existing, validated.slotId);
        }
        slots.put(validated, validated.slotId);
      };

      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onabort = () => {
        reject(failure ?? transaction.error ?? new Error('Save transaction was aborted'));
      };
      transaction.onerror = () => {
        failure ??= transaction.error ?? new Error('Save transaction failed');
      };
    });
  }

  remove(slotId: SaveSlotId): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const transaction = this.db.transaction([SLOT_STORE, BACKUP_STORE], 'readwrite');
      transaction.objectStore(SLOT_STORE).delete(slotId);
      transaction.objectStore(BACKUP_STORE).delete(slotId);
      transaction.oncomplete = () => {
        resolve();
      };
      transaction.onabort = () => {
        reject(transaction.error ?? new Error('Save deletion was aborted'));
      };
      transaction.onerror = () => {
        // The abort handler reports the failure.
      };
    });
  }

  close(): void {
    this.db.close();
  }
}

/**
 * Opens the local guest save store. Local saves are the default and work without a network.
 * Throws SaveStoreUnavailableError in private browsing or when storage is blocked. The caller must
 * keep the game playable and say that progress cannot be saved.
 */
export function openSaveStore(factory: IDBFactory = globalThis.indexedDB): Promise<SaveStore> {
  return new Promise<SaveStore>((resolve, reject) => {
    if (!factory) {
      reject(new SaveStoreUnavailableError('IndexedDB is not available in this browser'));
      return;
    }
    const request = factory.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SLOT_STORE)) db.createObjectStore(SLOT_STORE);
      if (!db.objectStoreNames.contains(BACKUP_STORE)) db.createObjectStore(BACKUP_STORE);
    };
    request.onsuccess = () => {
      resolve(new IndexedDbSaveStore(request.result));
    };
    request.onerror = () => {
      reject(
        new SaveStoreUnavailableError(
          `Could not open local saves: ${request.error?.message ?? 'unknown error'}`,
        ),
      );
    };
  });
}
