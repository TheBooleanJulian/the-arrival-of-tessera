import { MissionListSchema, type Mission } from '../schemas/mission';
import { parseContent } from '../schemas/common';

/**
 * No missions are scripted yet. The engine runs against an empty list, so mission logic is exercised
 * by tests only. Real missions arrive with the story scripts.
 */
const rawMissions: unknown = [];

export const MISSIONS: readonly Mission[] = parseContent(
  MissionListSchema,
  rawMissions,
  'mission content',
);
