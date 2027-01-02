import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import { openSaveStore, type SaveStore } from '@/systems/save/indexedDbSaveStore';
import type { GameSave } from '@/systems/save/saveSchema';

const NOW = new Date('2027-01-02T09:00:00.000Z');

function saveAt(revision: number): GameSave {
  return {
    ...createNewGameSave({
      saveId: 'save-remove',
      slotId: 'slot-2',
      presentation: 'female',
      gameVersion: '0.3.0',
      now: NOW,
    }),
    revision,
  };
}

describe('IndexedDB save store: deleting a slot', () => {
  let store: SaveStore;

  beforeEach(async () => {
    store = await openSaveStore(new IDBFactory());
  });

  it('removes the slot and its rolling backup', async () => {
    await store.write(saveAt(0));
    await store.write(saveAt(1));
    expect(await store.loadBackup('slot-2')).not.toBeNull();

    await store.remove('slot-2');

    expect(await store.load('slot-2')).toBeNull();
    expect(await store.loadBackup('slot-2')).toBeNull();
  });

  it('lets a new game use the slot again from revision 0', async () => {
    await store.write(saveAt(0));
    await store.remove('slot-2');
    await expect(store.write(saveAt(0))).resolves.toBeUndefined();
    expect((await store.load('slot-2'))?.revision).toBe(0);
  });

  it('does nothing harmful when the slot was already empty', async () => {
    await expect(store.remove('slot-3')).resolves.toBeUndefined();
  });
});
