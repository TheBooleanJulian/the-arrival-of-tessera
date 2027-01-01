import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import {
  openSaveStore,
  SaveConflictError,
  SaveStoreUnavailableError,
  type SaveStore,
} from '@/systems/save/indexedDbSaveStore';
import type { GameSave } from '@/systems/save/saveSchema';
import { SaveFormatError } from '@/systems/save/migrations';

const NOW = new Date('2027-01-01T09:00:00.000Z');

function saveWithRevision(revision: number, flag: boolean): GameSave {
  return {
    ...createNewGameSave({
      saveId: 'save-1',
      slotId: 'slot-1',
      presentation: 'male',
      gameVersion: '0.1.0',
      now: NOW,
    }),
    revision,
    narrativeFlags: { 'eastbank.test-flag': flag },
  };
}

describe('IndexedDB save store', () => {
  let factory: IDBFactory;
  let store: SaveStore;

  beforeEach(async () => {
    factory = new IDBFactory();
    store = await openSaveStore(factory);
  });

  it('returns null for a slot that was never written', async () => {
    expect(await store.load('slot-1')).toBeNull();
  });

  it('round-trips a save and keeps it across a reopened connection', async () => {
    const save = saveWithRevision(1, true);
    await store.write(save);
    store.close();

    const reopened = await openSaveStore(factory);
    expect(await reopened.load('slot-1')).toEqual(save);
    reopened.close();
  });

  it('keeps exactly one rolling backup: the version that was replaced', async () => {
    const first = saveWithRevision(1, false);
    const second = saveWithRevision(2, true);
    await store.write(first);
    await store.write(second);

    expect((await store.load('slot-1'))?.revision).toBe(2);
    expect(await store.loadBackup('slot-1')).toEqual(first);
  });

  it('refuses a stale write and leaves the stored save untouched', async () => {
    const current = saveWithRevision(4, true);
    await store.write(current);

    const stale = saveWithRevision(4, false);
    await expect(store.write(stale)).rejects.toBeInstanceOf(SaveConflictError);
    await expect(store.write(saveWithRevision(3, false))).rejects.toBeInstanceOf(SaveConflictError);

    expect(await store.load('slot-1')).toEqual(current);
  });

  it('rejects an invalid save before it touches storage', async () => {
    const invalid = { ...saveWithRevision(1, true), slotId: 'not-a-slot' } as unknown as GameSave;
    await expect(store.write(invalid)).rejects.toThrow();
    expect(await store.load('slot-1')).toBeNull();
  });

  it('reports corrupt stored data as an error instead of discarding it', async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open('tessera-saves', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('open failed'));
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('slots', 'readwrite');
      tx.objectStore('slots').put({ schemaVersion: 1, garbage: true }, 'slot-1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('write failed'));
    });
    db.close();

    await expect(store.load('slot-1')).rejects.toBeInstanceOf(SaveFormatError);
  });

  it('reports storage that cannot be opened as unavailable', async () => {
    // Node has no global indexedDB, so the default factory is undefined, as in a blocked browser.
    await expect(openSaveStore(undefined)).rejects.toBeInstanceOf(SaveStoreUnavailableError);
  });
});
