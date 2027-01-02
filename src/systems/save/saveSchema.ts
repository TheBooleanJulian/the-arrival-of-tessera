import { z } from 'zod';
import { FlagKeySchema, FlagValueSchema, IdSchema } from '@/data/schemas/common';
import { PresentationSchema } from '@/data/schemas/character';
import { DistrictIdSchema, DistrictStateSchema } from '@/data/schemas/district';
import { PhotoSchema } from '@/data/schemas/photo';

/** Bump when the persisted shape changes, and add a migration in migrations.ts. */
export const CURRENT_SAVE_SCHEMA_VERSION = 2;

/** Three manual slots plus autosave (SAVE_SYSTEM.md, PROPOSED). */
export const SAVE_SLOT_IDS = ['slot-1', 'slot-2', 'slot-3', 'autosave'] as const;
export const SaveSlotIdSchema = z.enum(SAVE_SLOT_IDS);
export type SaveSlotId = z.infer<typeof SaveSlotIdSchema>;

const IsoTimestampSchema = z.iso.datetime();

/** Persisted mission progress. Matches MissionProgress in narrative/missions/missionLogic. */
export const MissionProgressSchema = z.object({
  status: z.enum(['locked', 'active', 'completed']),
  completedObjectiveIds: z.array(IdSchema),
});

/**
 * Persisted game state, from the SAVE_SYSTEM.md starting contract with the version 2 additions.
 * Media blobs never go here: photographs are records (identity, subject, time), not image files.
 */
export const GameSaveSchema = z.object({
  schemaVersion: z.literal(CURRENT_SAVE_SCHEMA_VERSION),
  gameVersion: z.string().min(1),
  saveId: z.string().min(1),
  slotId: SaveSlotIdSchema,
  accountId: z.string().min(1).nullable(),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
  /** Increments on every write. Used to refuse stale writes and to compare local and cloud copies. */
  revision: z.number().int().nonnegative(),
  player: z.object({
    name: z.literal('Joey Tan'),
    presentation: PresentationSchema,
    districtId: DistrictIdSchema,
    locationId: IdSchema,
    position: z.tuple([z.number(), z.number(), z.number()]),
  }),
  progression: z.object({
    chapterId: IdSchema,
    /** Derived from `missions`: ids whose status is completed. */
    completedMissionIds: z.array(IdSchema),
    /** Derived from `missions`: ids whose status is active. */
    activeMissionIds: z.array(IdSchema),
  }),
  missions: z.record(IdSchema, MissionProgressSchema),
  narrativeFlags: z.record(FlagKeySchema, FlagValueSchema),
  relationships: z.record(IdSchema, z.record(IdSchema, z.union([z.number(), z.string()]))),
  districtStates: z.record(DistrictIdSchema, DistrictStateSchema),
  discoveredEvidenceIds: z.array(IdSchema),
  photos: z.array(PhotoSchema),
  settings: z.record(z.string(), z.unknown()),
});

export type GameSave = z.infer<typeof GameSaveSchema>;
