export interface StoredPhotoMedia {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  createdAt: string;
}
export interface PhotoMediaRepository {
  put(media: StoredPhotoMedia): Promise<void>;
  get(id: string): Promise<StoredPhotoMedia | null>;
  delete(id: string): Promise<void>;
  listIds(): Promise<string[]>;
}
/** IndexedDB media store. Image blobs never enter JSON save records. */
export class IndexedDbPhotoMediaRepository implements PhotoMediaRepository {
  private database: Promise<IDBDatabase> | null = null;
  constructor(
    private readonly databaseName = 'arrival-of-tessera-media',
    private readonly storeName = 'photos',
    private readonly maxPhotoBytes = 8 * 1024 * 1024,
  ) {}
  async put(media: StoredPhotoMedia): Promise<void> {
    if (media.blob.size === 0 || media.blob.size > this.maxPhotoBytes)
      throw new Error('Photo media exceeds the configured size limit');
    const db = await this.open();
    await runTransaction(db, this.storeName, 'readwrite', (store) => {
      store.put(media);
    });
  }
  async get(id: string): Promise<StoredPhotoMedia | null> {
    const db = await this.open();
    return runTransaction(db, this.storeName, 'readonly', (store, resolve) => {
      const request = store.get(id);
      request.onsuccess = () => resolve((request.result as StoredPhotoMedia | undefined) ?? null);
    });
  }
  async delete(id: string): Promise<void> {
    const db = await this.open();
    await runTransaction(db, this.storeName, 'readwrite', (store) => {
      store.delete(id);
    });
  }
  async listIds(): Promise<string[]> {
    const db = await this.open();
    return runTransaction(db, this.storeName, 'readonly', (store, resolve) => {
      const request = store.getAllKeys();
      request.onsuccess = () => resolve(request.result.map(String));
    });
  }
  private open(): Promise<IDBDatabase> {
    if (this.database) return this.database;
    this.database = new Promise((resolve, reject) => {
      const request = indexedDB.open(this.databaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(this.storeName))
          request.result.createObjectStore(this.storeName, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error('Unable to open photo media database'));
      request.onblocked = () =>
        reject(new Error('Photo media database upgrade is blocked by another tab'));
    });
    return this.database;
  }
}
function runTransaction<T = void>(
  db: IDBDatabase,
  name: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, resolve: (value: T) => void) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    operation(tx.objectStore(name), resolve);
    tx.oncomplete = () => resolve(undefined as T);
    tx.onerror = () => reject(tx.error ?? new Error('Photo media transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('Photo media transaction aborted'));
  });
}
