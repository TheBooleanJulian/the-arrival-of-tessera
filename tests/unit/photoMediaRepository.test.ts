import { beforeEach, describe, expect, it } from 'vitest';
import 'fake-indexeddb/auto';
import { IndexedDbPhotoMediaRepository } from '@/gameplay/photography/PhotoMediaRepository';
describe('IndexedDbPhotoMediaRepository', () => {
  let repository: IndexedDbPhotoMediaRepository;
  beforeEach(() => {
    repository = new IndexedDbPhotoMediaRepository('media-test-' + crypto.randomUUID());
  });
  it('stores, retrieves, lists and deletes image blobs', async () => {
    const record = {
      id: 'photo-one',
      blob: new Blob(['image-bytes'], { type: 'image/webp' }),
      mimeType: 'image/webp',
      width: 640,
      height: 480,
      createdAt: '2042-01-01T00:00:00.000Z',
    };
    await repository.put(record);
    expect((await repository.get(record.id))?.blob.size).toBe(record.blob.size);
    expect(await repository.listIds()).toEqual([record.id]);
    await repository.delete(record.id);
    expect(await repository.get(record.id)).toBeNull();
  });
  it('rejects blobs above the per-photo size limit', async () => {
    const limited = new IndexedDbPhotoMediaRepository(
      'media-limit-' + crypto.randomUUID(),
      'photos',
      4,
    );
    await expect(
      limited.put({
        id: 'large',
        blob: new Blob(['12345']),
        mimeType: 'text/plain',
        width: 1,
        height: 1,
        createdAt: '2042-01-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(/size limit/);
  });
});
