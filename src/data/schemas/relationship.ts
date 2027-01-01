import { z } from 'zod';
import { IdSchema } from './common';

export const RelationshipDimensionSchema = z.enum(['trust', 'respect', 'cooperation', 'closeness']);

/** Bounded authored relationship dimensions. Zero is neutral; positive and negative values are not morality. */
export const RelationshipStateSchema = z.object({
  trust: z.number().int().min(-100).max(100).default(0),
  respect: z.number().int().min(-100).max(100).default(0),
  cooperation: z.number().int().min(-100).max(100).default(0),
  closeness: z.number().int().min(-100).max(100).default(0),
});

export const RelationshipEntrySchema = z.object({
  characterId: IdSchema,
  state: RelationshipStateSchema,
});

export const RelationshipListSchema = z
  .array(RelationshipEntrySchema)
  .refine(
    (items) => new Set(items.map((i) => i.characterId)).size === items.length,
    'relationship character ids must be unique',
  );

export type RelationshipDimension = z.infer<typeof RelationshipDimensionSchema>;
export type RelationshipState = z.infer<typeof RelationshipStateSchema>;
export type RelationshipMap = Record<string, RelationshipState>;
