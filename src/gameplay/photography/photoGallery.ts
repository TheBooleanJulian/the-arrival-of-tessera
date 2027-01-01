import type { PhotoCapture } from '@/data/schemas/photography';

export interface PhotoGalleryEntry {
  id: string;
  capturedAt: string;
  source: 'phone' | 'mirrorless';
  districtId: string;
  locationId: string;
  subjectId: string;
  imageAssetKey: string;
  observation: string;
  evidenceId?: string;
}

/** Projects metadata for the gallery; it does not load or duplicate image bytes. */
export function buildPhotoGallery(captures: readonly PhotoCapture[]): PhotoGalleryEntry[] {
  return [...captures]
    .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt) || a.id.localeCompare(b.id))
    .map(
      ({
        id,
        capturedAt,
        source,
        districtId,
        locationId,
        subjectId,
        imageAssetKey,
        observation,
        evidenceId,
      }) => ({
        id,
        capturedAt,
        source,
        districtId,
        locationId,
        subjectId,
        imageAssetKey,
        observation,
        ...(evidenceId ? { evidenceId } : {}),
      }),
    );
}
