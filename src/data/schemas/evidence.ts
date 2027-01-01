import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';

/** Evidence kinds from GAMEPLAY_SYSTEMS.md (PROPOSED). */
export const EVIDENCE_KINDS = ['photograph', 'observation', 'document', 'testimony'] as const;
export const CONFIDENCE_LEVELS = ['low', 'medium', 'high'] as const;

/**
 * An evidence record separates what was recorded (observation) from what the player infers
 * (interpretation). Evidence never proves a hypothesis by itself.
 */
export const EvidenceSchema = z.object({
  id: IdSchema,
  status: ContentStatusSchema,
  title: z.string().min(1),
  kind: z.enum(EVIDENCE_KINDS),
  source: z.string().min(1),
  /** Optional capture metadata; media bytes are stored separately from save metadata. */
  subjectId: IdSchema.optional(),
  locationId: IdSchema.optional(),
  capturedAt: z.iso.datetime().optional(),
  observation: z.string().min(1),
  interpretation: z.string().min(1).optional(),
  confidence: z.enum(CONFIDENCE_LEVELS).optional(),
});

export const EvidenceListSchema = z
  .array(EvidenceSchema)
  .refine(hasUniqueIds, 'evidence ids must be unique');

export type Evidence = z.infer<typeof EvidenceSchema>;
