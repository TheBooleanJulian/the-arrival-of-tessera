import type { Presentation } from '@/data/schemas/character';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import { withNarrativeSnapshot } from './narrativeSaveAdapter';
import { GameSaveSchema, type GameSave, type SaveSlotId } from './saveSchema';

export interface BuildSaveInput {
  /** The save being played. Gameplay state with no live source yet is carried over from it. */
  readonly active: GameSave;
  /** The save stored in the destination slot, or null when it is empty. Identity and revision only. */
  readonly previous: GameSave | null;
  readonly slotId: SaveSlotId;
  readonly gameVersion: string;
  readonly now: Date;
  /** Only used when the slot is empty. */
  readonly newSaveId: () => string;
  readonly presentation: Presentation;
  readonly position: readonly [number, number, number];
  readonly chapterId: string;
  readonly narrative: NarrativeSnapshot;
  /** Ids of the photographs taken so far. Image bytes stay in the media repository. */
  readonly photographIds: readonly string[];
}

/**
 * Pure: builds the save to write for the current state. A write to an occupied slot keeps that
 * slot's identity and creation time and moves its revision forward, so stale writes are refused.
 * Nothing else comes from the stored save, which may belong to a different playthrough.
 */
export function buildSave(input: BuildSaveInput): GameSave {
  const timestamp = input.now.toISOString();
  const { active, previous } = input;
  const withNarrative = withNarrativeSnapshot(active, input.narrative);
  return GameSaveSchema.parse({
    ...withNarrative,
    gameVersion: input.gameVersion,
    saveId: previous ? previous.saveId : input.newSaveId(),
    slotId: input.slotId,
    accountId: previous ? previous.accountId : active.accountId,
    createdAt: previous ? previous.createdAt : timestamp,
    updatedAt: timestamp,
    revision: previous ? previous.revision + 1 : 0,
    player: {
      ...active.player,
      presentation: input.presentation,
      position: [input.position[0], input.position[1], input.position[2]],
    },
    progression: { ...withNarrative.progression, chapterId: input.chapterId },
    photographIds: [...input.photographIds],
  });
}
