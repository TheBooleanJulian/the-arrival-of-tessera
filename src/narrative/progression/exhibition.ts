import { CHAPTERS } from '@/data/content/chapters';
import { EXHIBITION_VARIANTS, type ExhibitionVariant } from '@/data/content/exhibition';

/**
 * Pure: the exhibition variant that applies in a chapter. A variant applies from its chapter
 * onward, so the latest variant at or before the current chapter wins. Returns null when no variant
 * applies yet.
 */
export function selectExhibitionVariant(
  chapterId: string,
  variants: readonly ExhibitionVariant[] = EXHIBITION_VARIANTS,
  chapters: readonly { readonly id: string }[] = CHAPTERS,
): ExhibitionVariant | null {
  const current = chapters.findIndex((chapter) => chapter.id === chapterId);
  if (current === -1) {
    throw new Error(`Unknown chapter "${chapterId}"`);
  }
  let best: ExhibitionVariant | null = null;
  let bestIndex = -1;
  for (const variant of variants) {
    const index = chapters.findIndex((chapter) => chapter.id === variant.fromChapterId);
    if (index === -1) {
      throw new Error(`Exhibition variant refers to unknown chapter "${variant.fromChapterId}"`);
    }
    if (index <= current && index > bestIndex) {
      best = variant;
      bestIndex = index;
    }
  }
  return best;
}
