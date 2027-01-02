import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';

/** Photo metadata only. Image bytes are stored by the media repository, never in save JSON. */
export const PhotoCaptureSchema = z.object({
  id: IdSchema,
  status: ContentStatusSchema,
  source: z.enum(['phone', 'mirrorless']),
  capturedAt: z.iso.datetime(),
  districtId: IdSchema,
  locationId: IdSchema,
  subjectId: IdSchema,
  imageAssetKey: IdSchema,
  observation: z.string().min(1),
  evidenceId: IdSchema.optional(),
  camera: z
    .object({
      focalLengthMm: z.number().positive().optional(),
      aperture: z.number().positive().optional(),
      shutterSeconds: z.number().positive().optional(),
      iso: z.number().int().positive().optional(),
    })
    .optional(),
});

export const PhotoCaptureListSchema = z
  .array(PhotoCaptureSchema)
  .refine(hasUniqueIds, 'photo ids must be unique');

export const PhotographyObjectiveSchema = z.object({
  id: IdSchema,
  subjectId: IdSchema,
  requiredCount: z.number().int().positive().default(1),
  source: z.enum(['phone', 'mirrorless', 'either']).default('mirrorless'),
});

export const PhotographyGigSchema = z
  .object({
    id: IdSchema,
    status: ContentStatusSchema,
    title: z.string().min(1),
    brief: z.string().min(1),
    clientId: IdSchema,
    locationId: IdSchema,
    districtId: IdSchema,
    objectives: z.array(PhotographyObjectiveSchema).min(1),
    reward: z.object({
      currency: z.literal('meridian-credit'),
      amount: z.number().int().nonnegative(),
      reputation: z.number().int().min(-100).max(100).default(0),
    }),
  })
  .refine(
    (gig) =>
      new Set(gig.objectives.map((objective) => objective.id)).size === gig.objectives.length,
    'gig objective ids must be unique',
  );

export type PhotoCapture = z.infer<typeof PhotoCaptureSchema>;
export type PhotographyGig = z.infer<typeof PhotographyGigSchema>;
export type PhotographyObjective = z.infer<typeof PhotographyObjectiveSchema>;
