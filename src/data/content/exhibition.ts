import { z } from 'zod';
import { ContentStatusSchema, IdSchema, parseContent } from '../schemas/common';

/**
 * The Tessera Exhibition recurs across the game. Its Tessera installation and its interpretation
 * change with the story, so each variant applies from a chapter onward. Only the prologue variant
 * exists until the story is scripted. Copy is placeholder and must not ship as canon.
 */
export const ExhibitionVariantSchema = z.object({
  fromChapterId: IdSchema,
  status: ContentStatusSchema,
  title: z.string().min(1),
  venue: z.string().min(1),
  blurb: z.string().min(1),
});

const rawVariants: unknown = [
  {
    fromChapterId: 'prologue',
    status: 'placeholder',
    title: 'The Tessera Exhibition',
    venue: 'Meridian National Museum',
    blurb:
      'Placeholder copy. The exhibition traces how Meridian has changed, and its Tessera display is still being written.',
  },
];

export type ExhibitionVariant = z.infer<typeof ExhibitionVariantSchema>;

export const EXHIBITION_VARIANTS: readonly ExhibitionVariant[] = parseContent(
  z.array(ExhibitionVariantSchema),
  rawVariants,
  'exhibition content',
);
