import type { DistrictState, DistrictVariable } from '@/data/schemas/district';
import { clamp } from '@/shared/math';

/**
 * Named thresholds for reading a district value as low, mid or high (PROPOSED in GAMEPLAY_SYSTEMS.md).
 * These gate authored scenes. They are not a morality score.
 */
export const DISTRICT_LOW_MAX = 33;
export const DISTRICT_HIGH_MIN = 67;

export type DistrictBand = 'low' | 'mid' | 'high';

export function bandOf(value: number): DistrictBand {
  if (value <= DISTRICT_LOW_MAX) return 'low';
  if (value >= DISTRICT_HIGH_MIN) return 'high';
  return 'mid';
}

/** Pure: returns a new state with one variable moved and clamped to 0–100. */
export function applyDistrictDelta(
  state: DistrictState,
  variable: DistrictVariable,
  delta: number,
): DistrictState {
  return { ...state, [variable]: clamp(state[variable] + delta, 0, 100) };
}
