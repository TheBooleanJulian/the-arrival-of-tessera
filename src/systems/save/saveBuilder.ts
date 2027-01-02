import type { Presentation } from '@/data/schemas/character';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import { withNarrativeSnapshot } from './narrativeSaveAdapter';
import { createNewGameSave } from './newGame';
import { GameSaveSchema, type GameSave, type SaveSlotId } from './saveSchema';

export interface BuildSaveInput {
  /** The save currently in the slot, or null when the slot is empty. */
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
 * Pure: builds the save to write for the current state. A write to an occupied slot keeps the
 * save's identity and creation time and moves the revision forward, so stale writes are refused.
 */
export function buildSave(input: BuildSaveInput): GameSave {
  const timestamp = input.now.toISOString();
  const previous = input.previous;
  const base =
    previous ??
    createNewGameSave({
      saveId: input.newSaveId(),
      slotId: input.slotId,
      presentation: input.presentation,
      gameVersion: input.gameVersion,
      now: input.now,
    });
  const withNarrative = withNarrativeSnapshot(base, input.narrative);
  return GameSaveSchema.parse({
    ...withNarrative,
    gameVersion: input.gameVersion,
    slotId: input.slotId,
    updatedAt: timestamp,
    revision: previous ? previous.revision + 1 : base.revision,
    player: {
      ...base.player,
      presentation: input.presentation,
      position: [input.position[0], input.position[1], input.position[2]],
    },
    progression: { ...withNarrative.progression, chapterId: input.chapterId },
    photographIds: [...input.photographIds],
  });
}
