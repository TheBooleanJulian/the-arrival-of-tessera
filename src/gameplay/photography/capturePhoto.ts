import { PhotoCaptureSchema, type PhotoCapture } from '@/data/schemas/photography';
import type { PhotoMediaRepository } from './PhotoMediaRepository';
import type { GameEventBus } from '@/shared/events/gameEvents';
export interface CapturePhotoInput {
  id: string;
  source: 'phone' | 'mirrorless';
  districtId: string;
  locationId: string;
  subjectId: string;
  observation: string;
  canvas: HTMLCanvasElement;
  media: PhotoMediaRepository;
  events?: GameEventBus;
  now?: () => Date;
  mimeType?: 'image/webp' | 'image/jpeg' | 'image/png';
  quality?: number;
}
/** Stores a viewfinder capture before publishing the semantic mission event. */
export async function capturePhoto(input: CapturePhotoInput): Promise<PhotoCapture> {
  const mimeType = input.mimeType ?? 'image/webp';
  const blob = await encodeCanvas(input.canvas, mimeType, input.quality ?? 0.82);
  const capturedAt = (input.now?.() ?? new Date()).toISOString();
  const record = PhotoCaptureSchema.parse({
    id: input.id,
    status: 'proposed',
    source: input.source,
    capturedAt,
    districtId: input.districtId,
    locationId: input.locationId,
    subjectId: input.subjectId,
    imageAssetKey: 'photo-' + input.id,
    observation: input.observation,
  });
  await input.media.put({
    id: record.id,
    blob,
    mimeType: blob.type || mimeType,
    width: input.canvas.width,
    height: input.canvas.height,
    createdAt: capturedAt,
  });
  input.events?.emit('narrative.mission-event', {
    event: { type: 'photograph', targetId: record.subjectId },
  });
  return record;
}
function encodeCanvas(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('The browser could not encode this photograph')),
      mimeType,
      Math.min(1, Math.max(0, quality)),
    ),
  );
}
