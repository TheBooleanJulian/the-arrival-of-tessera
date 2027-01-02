import type { Presentation } from '@/data/schemas/character';
import type { DistrictState } from '@/data/schemas/district';
import { PLAYER_CENTER_HEIGHT } from '@/gameplay/player/playerDimensions';
import {
  GameSaveSchema,
  CURRENT_SAVE_SCHEMA_VERSION,
  type GameSave,
  type SaveSlotId,
} from './saveSchema';

/**
 * Development start point only. The real opening location is TBD in the design documents, so this
 * is a test-scene placeholder and must be replaced when Eastbank exists.
 */
export const DEVELOPMENT_START = {
  chapterId: 'prologue',
  districtId: 'eastbank',
  locationId: 'dev-test-scene',
  /** Matches TEST_SCENE_SPAWN in DevTestScene.ts (a test checks this). Replace with the Eastbank start when it exists. */
  position: [0, PLAYER_CENTER_HEIGHT, 4] as [number, number, number],
} as const;

/**
 * Starting district values are a placeholder midpoint. Real starting values are a narrative-design
 * decision still open in DECISIONS_AND_OPEN_QUESTIONS.md.
 */
const PLACEHOLDER_DISTRICT_STATE: DistrictState = {
  adoption: 50,
  publicTrust: 50,
  economicHealth: 50,
  socialCohesion: 50,
  infrastructureStability: 50,
};

export interface NewGameOptions {
  saveId: string;
  slotId: SaveSlotId;
  presentation: Presentation;
  gameVersion: string;
  now: Date;
  /** Must be higher than the stored revision when the new game replaces a save. Defaults to 0. */
  revision?: number;
}

export function createNewGameSave(options: NewGameOptions): GameSave {
  const timestamp = options.now.toISOString();
  return GameSaveSchema.parse({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    gameVersion: options.gameVersion,
    saveId: options.saveId,
    slotId: options.slotId,
    accountId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: options.revision ?? 0,
    player: {
      name: 'Joey Tan',
      presentation: options.presentation,
      districtId: DEVELOPMENT_START.districtId,
      locationId: DEVELOPMENT_START.locationId,
      position: DEVELOPMENT_START.position,
    },
    missionProgress: {},
    progression: {
      chapterId: DEVELOPMENT_START.chapterId,
      completedMissionIds: [],
      activeMissionIds: [],
    },
    narrativeFlags: {},
    relationships: {},
    districtStates: {
      eastbank: PLACEHOLDER_DISTRICT_STATE,
      'meridian-central': PLACEHOLDER_DISTRICT_STATE,
      foundry: PLACEHOLDER_DISTRICT_STATE,
      northpoint: PLACEHOLDER_DISTRICT_STATE,
      'old-harbour': PLACEHOLDER_DISTRICT_STATE,
    },
    discoveredEvidenceIds: [],
    photographIds: [],
    settings: {},
  });
}
