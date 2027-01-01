import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';
import { DistrictIdSchema } from './district';

/** Player presentation. Same name, biography and narrative role for both (CHARACTER_BIBLE.md, CANON). */
export const PRESENTATIONS = ['male', 'female'] as const;
export const PresentationSchema = z.enum(PRESENTATIONS);
export type Presentation = z.infer<typeof PresentationSchema>;

export const CharacterSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  status: ContentStatusSchema,
  /** Only the player character has presentations. */
  presentations: z.array(PresentationSchema).min(1).optional(),
  homeDistrict: DistrictIdSchema.optional(),
});

export type Character = z.infer<typeof CharacterSchema>;

export const CharacterListSchema = z
  .array(CharacterSchema)
  .refine(hasUniqueIds, 'character ids must be unique');
