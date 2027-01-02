import { z } from 'zod';
import { IdSchema } from './common';

/**
 * A photograph the player took with the phone. Photos are records, not image files. Image storage
 * is a later decision (SAVE_SYSTEM.md). `evidenceId` is the subject the photo documents, or null.
 */
export const PhotoSchema = z.object({
  id: IdSchema,
  evidenceId: IdSchema.nullable(),
  takenAt: z.iso.datetime(),
});

export type Photo = z.infer<typeof PhotoSchema>;
