import { describe, expect, it } from 'vitest';
import { CHAPTERS, chapterIndex, FIRST_CHAPTER_ID } from '@/data/content/chapters';
import { EXHIBITION_VARIANTS, type ExhibitionVariant } from '@/data/content/exhibition';
import { nearestInteractable, type Interactable } from '@/gameplay/interaction/interactables';
import { selectExhibitionVariant } from '@/narrative/progression/exhibition';

function interactable(
  id: string,
  position: readonly [number, number, number],
  radius = 2,
): Interactable {
  return { id, kind: 'dialogue', targetId: id, position, radius, label: id };
}

describe('nearestInteractable', () => {
  it('returns null when nothing is in reach', () => {
    expect(nearestInteractable([0, 0, 0], [])).toBeNull();
    expect(nearestInteractable([0, 0, 0], [interactable('far', [3, 0, 0])])).toBeNull();
  });

  it('picks the closest interaction within its radius', () => {
    const a = interactable('a', [1.5, 0, 0]);
    const b = interactable('b', [0, 0, 1]);
    expect(nearestInteractable([0, 0, 0], [a, b])?.id).toBe('b');
  });

  it('measures on the ground plane, so height does not put an interaction out of reach', () => {
    expect(nearestInteractable([0, 0, 0], [interactable('high', [0, 10, 0])])?.id).toBe('high');
  });

  it('gives ties to the earlier entry, so placement order is predictable', () => {
    const first = interactable('first', [0, 0, 1]);
    const second = interactable('second', [0, 0, 1]);
    expect(nearestInteractable([0, 0, 0], [first, second])?.id).toBe('first');
  });
});

describe('chapter order', () => {
  it('starts at the prologue and ends at the epilogue', () => {
    expect(CHAPTERS[0]?.id).toBe(FIRST_CHAPTER_ID);
    expect(CHAPTERS.at(-1)?.id).toBe('epilogue');
  });

  it('places chapters in story order and reports unknown ids as -1', () => {
    expect(chapterIndex('prologue')).toBe(0);
    expect(chapterIndex('act-2')).toBeGreaterThan(chapterIndex('act-1'));
    expect(chapterIndex('not-a-chapter')).toBe(-1);
  });
});

describe('exhibition variants', () => {
  const early: ExhibitionVariant = {
    fromChapterId: 'prologue',
    status: 'placeholder',
    title: 'Early',
    venue: 'Meridian National Museum',
    blurb: 'Early copy.',
  };
  const later: ExhibitionVariant = { ...early, fromChapterId: 'act-2', title: 'Later' };

  it('uses the prologue variant for the prologue', () => {
    expect(selectExhibitionVariant('prologue')?.title).toBe('The Tessera Exhibition');
    expect(selectExhibitionVariant('prologue')?.venue).toBe('Meridian National Museum');
  });

  it('keeps the latest variant that has started by the current chapter', () => {
    expect(selectExhibitionVariant('act-1', [early, later])?.title).toBe('Early');
    expect(selectExhibitionVariant('act-2', [early, later])?.title).toBe('Later');
    expect(selectExhibitionVariant('epilogue', [early, later])?.title).toBe('Later');
  });

  it('returns null before the first variant applies', () => {
    expect(selectExhibitionVariant('prologue', [later])).toBeNull();
  });

  it('refuses an unknown chapter, and a variant that names one', () => {
    expect(() => selectExhibitionVariant('nope', EXHIBITION_VARIANTS)).toThrow(/Unknown chapter/);
    const broken = { ...early, fromChapterId: 'nope' };
    expect(() => selectExhibitionVariant('prologue', [broken])).toThrow(/unknown chapter/);
  });
});
