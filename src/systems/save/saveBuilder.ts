import type { Presentation } from '@/data/schemas/character';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import type { MissionProgressMap } from '@/narrative/missions/missionLogic';
import { createNewGameSave, DEVELOPMENT_START } from './newGame';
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
}

/** Pure: the mission lists kept for convenience, derived from the full progress map. */
export function deriveMissionLists(missions: MissionProgressMap): {
  completedMissionIds: string[];
  activeMissionIds: string[];
} {
  const completedMissionIds: string[] = [];
  const activeMissionIds: string[] = [];
  for (const [id, progress] of Object.entries(missions)) {
    if (progress.status === 'completed') completedMissionIds.push(id);
    if (progress.status === 'active') activeMissionIds.push(id);
  }
  return { completedMissionIds, activeMissionIds };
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
  const missions = input.narrative.missions;
  const position: [number, number, number] = [
    input.position[0],
    input.position[1],
    input.position[2],
  ];
  return GameSaveSchema.parse({
    ...base,
    schemaVersion: base.schemaVersion,
    gameVersion: input.gameVersion,
    slotId: input.slotId,
    updatedAt: timestamp,
    revision: previous ? previous.revision + 1 : base.revision,
    player: {
      ...base.player,
      presentation: input.presentation,
      districtId: previous ? previous.player.districtId : DEVELOPMENT_START.districtId,
      locationId: previous ? previous.player.locationId : DEVELOPMENT_START.locationId,
      position,
    },
    progression: {
      chapterId: input.chapterId,
      ...deriveMissionLists(missions),
    },
    missions,
    narrativeFlags: { ...input.narrative.flags },
    discoveredEvidenceIds: [...input.narrative.discoveredEvidenceIds],
    photos: [...input.narrative.photos],
  });
}
