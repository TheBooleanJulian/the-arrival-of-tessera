import { describe, expect, it } from 'vitest';
import { PhotographyGigSchema, PhotoCaptureSchema } from '@/data/schemas/photography';
import {
  acceptGig,
  createGigProgress,
  recordGigCapture,
} from '@/gameplay/photography/photographyLogic';
import { buildPhotoGallery } from '@/gameplay/photography/photoGallery';

const gig = PhotographyGigSchema.parse({
  id: 'old-harbour-event',
  status: 'proposed',
  title: 'Old Harbour community gathering',
  brief: 'Document the gathering and its waterfront setting.',
  clientId: 'harbour-community',
  locationId: 'harbour-promenade',
  districtId: 'old-harbour',
  objectives: [
    { id: 'crowd', subjectId: 'gathering-crowd', requiredCount: 2, source: 'mirrorless' },
    { id: 'waterfront', subjectId: 'harbourfront', source: 'either' },
  ],
  reward: { currency: 'meridian-credit', amount: 120, reputation: 2 },
});
const capture = (id: string, subjectId: string, source: 'phone' | 'mirrorless' = 'mirrorless') =>
  PhotoCaptureSchema.parse({
    id,
    status: 'proposed',
    source,
    capturedAt: '2042-05-01T10:00:00.000Z',
    districtId: 'old-harbour',
    locationId: 'harbour-promenade',
    subjectId,
    imageAssetKey: 'photo-' + id,
    observation: 'A documented scene.',
  });

describe('photography systems', () => {
  it('requires an accepted gig and the requested camera source', () => {
    const initial = createGigProgress(gig);
    expect(
      recordGigCapture(gig, initial, capture('one', 'gathering-crowd')).objectives[0]!
        .capturedCount,
    ).toBe(0);
    const accepted = acceptGig(initial);
    expect(
      recordGigCapture(gig, accepted, capture('two', 'gathering-crowd', 'phone')).objectives[0]!
        .capturedCount,
    ).toBe(0);
  });

  it('completes required objectives without counting unrelated subjects', () => {
    let progress = acceptGig(createGigProgress(gig));
    progress = recordGigCapture(gig, progress, capture('one', 'unrelated'));
    const firstCrowdPhoto = capture('two', 'gathering-crowd');
    progress = recordGigCapture(gig, progress, firstCrowdPhoto);
    progress = recordGigCapture(gig, progress, firstCrowdPhoto);
    expect(progress.objectives[0]!.capturedCount).toBe(1);
    progress = recordGigCapture(gig, progress, capture('three', 'gathering-crowd'));
    expect(progress.completed).toBe(false);
    progress = recordGigCapture(gig, progress, capture('four', 'harbourfront', 'phone'));
    expect(progress.completed).toBe(true);
  });

  it('projects a newest-first gallery without copying media bytes', () => {
    const gallery = buildPhotoGallery([
      capture('older', 'harbourfront'),
      { ...capture('newer', 'gathering-crowd'), capturedAt: '2042-05-02T10:00:00.000Z' },
    ]);
    expect(gallery.map((photo) => photo.id)).toEqual(['newer', 'older']);
    expect(gallery[0]!.imageAssetKey).toBe('photo-newer');
  });
});
