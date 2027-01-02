import { describe, expect, it } from 'vitest';
import { createNewGameSave } from '@/systems/save/newGame';
import { photoCapturesFromSave, withPhotoCaptures } from '@/systems/save/photoSaveAdapter';

describe('photo save adapter', () => {
  it('persists validated capture metadata while keeping media bytes out of save data', () => {
    const save = createNewGameSave({
      saveId: 'photo-save',
      slotId: 'slot-1',
      presentation: 'female',
      gameVersion: '0.3.0-alpha.1',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const captures = [
      {
        id: 'eastbank-shopfront-shot',
        status: 'proposed' as const,
        source: 'phone' as const,
        capturedAt: '2027-01-02T00:00:00.000Z',
        districtId: 'eastbank',
        locationId: 'eastbank-greybox',
        subjectId: 'eastbank-old-shopfront',
        imageAssetKey: 'photo-eastbank-shopfront-shot',
        observation: 'The old shopfront is still open.',
      },
    ];
    const result = withPhotoCaptures(save, captures);
    expect(result.photographIds).toEqual(['eastbank-shopfront-shot']);
    expect(photoCapturesFromSave(result)).toEqual(captures);
    expect(JSON.stringify(result)).not.toContain('data:image');
  });

  it('rejects duplicate capture IDs and does not mutate the original save', () => {
    const save = createNewGameSave({
      saveId: 'photo-save-2',
      slotId: 'slot-2',
      presentation: 'male',
      gameVersion: '0.3.0-alpha.1',
      now: new Date('2027-01-02T00:00:00.000Z'),
    });
    const capture = {
      id: 'duplicate-photo',
      status: 'proposed' as const,
      source: 'phone' as const,
      capturedAt: '2027-01-02T00:00:00.000Z',
      districtId: 'eastbank',
      locationId: 'eastbank-greybox',
      subjectId: 'eastbank-old-shopfront',
      imageAssetKey: 'photo-duplicate',
      observation: 'A duplicate test capture.',
    };
    expect(() => withPhotoCaptures(save, [capture, capture])).toThrow();
    expect(save.photoCaptures).toEqual([]);
  });
});
