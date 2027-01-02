import type { PhotoCapture } from '@/data/schemas/photography';
import { PhotoCaptureListSchema } from '@/data/schemas/photography';
import type { GameSave } from './saveSchema';

export function withPhotoCaptures(save: GameSave, captures: readonly PhotoCapture[]): GameSave {
  const validated = PhotoCaptureListSchema.parse(captures);
  return {
    ...save,
    photoCaptures: validated.map((capture) => ({ ...capture })),
    photographIds: validated.map((capture) => capture.id),
  };
}

export function photoCapturesFromSave(save: GameSave): PhotoCapture[] {
  return save.photoCaptures.map((capture) => ({ ...capture }));
}
