import { z } from 'zod';

/** The five districts from WORLD_BIBLE.md (CANON). */
export const DISTRICT_IDS = [
  'eastbank',
  'meridian-central',
  'foundry',
  'northpoint',
  'old-harbour',
] as const;

export const DistrictIdSchema = z.enum(DISTRICT_IDS);
export type DistrictId = z.infer<typeof DistrictIdSchema>;

/** Bounded 0–100 district value. Suggested variables from GAMEPLAY_SYSTEMS.md (PROPOSED). */
const DistrictValueSchema = z.number().min(0).max(100);

export const DistrictStateSchema = z.object({
  adoption: DistrictValueSchema,
  publicTrust: DistrictValueSchema,
  economicHealth: DistrictValueSchema,
  socialCohesion: DistrictValueSchema,
  infrastructureStability: DistrictValueSchema,
});

export type DistrictState = z.infer<typeof DistrictStateSchema>;
export type DistrictVariable = keyof DistrictState;
