import { z } from 'zod';
import { IdSchema, hasUniqueIds, parseContent } from '../schemas/common';

/**
 * Chapter order from GDD section 8. Content that depends on the story's progress (such as the
 * exhibition) is chosen by the position of a chapter in this list.
 */
export const ChapterSchema = z.object({
  id: IdSchema,
  title: z.string().min(1),
});

const rawChapters: unknown = [
  { id: 'prologue', title: 'Prologue: Ordinary Life' },
  { id: 'act-1', title: 'Act I: Discovery' },
  { id: 'act-2', title: 'Act II: Adoption' },
  { id: 'act-3', title: 'Act III: Polarisation' },
  { id: 'act-4', title: 'Act IV: Inevitability and Limits' },
  { id: 'act-5', title: 'Act V: Cooperation and Transition' },
  { id: 'epilogue', title: 'Epilogue' },
];

const chapterList = parseContent(z.array(ChapterSchema), rawChapters, 'chapter content');
if (!hasUniqueIds(chapterList)) {
  throw new Error('Invalid chapter content: chapter ids must be unique');
}

export const CHAPTERS: readonly z.infer<typeof ChapterSchema>[] = chapterList;

export const FIRST_CHAPTER_ID = 'prologue';

/** Position of a chapter in story order, or -1 for an unknown id. */
export function chapterIndex(chapterId: string): number {
  return CHAPTERS.findIndex((chapter) => chapter.id === chapterId);
}
