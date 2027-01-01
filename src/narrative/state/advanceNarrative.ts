import type { Mission } from '@/data/schemas/mission';
import { applyEffects, type FlagMap } from '@/narrative/flags/applyEffects';
import { refreshMissions, type MissionProgressMap } from '@/narrative/missions/missionLogic';

export interface NarrativeState {
  flags: FlagMap;
  missions: MissionProgressMap;
}

export interface AdvanceResult extends NarrativeState {
  activated: string[];
  completed: string[];
}

/**
 * Pure: repeats mission refresh and effect application until nothing changes, so one completed
 * mission can unlock the next in the same update.
 *
 * Each productive pass activates or completes at least one mission, and a mission can do each only
 * once, so at most 2N productive passes exist. The final pass is one more. The bound is therefore
 * exact for any valid content, and the throw below is an invariant guard.
 */
export function advanceNarrative(
  missions: readonly Mission[],
  state: NarrativeState,
): AdvanceResult {
  const maxPasses = missions.length * 2 + 1;
  let flags = state.flags;
  let progress = state.missions;
  const activated: string[] = [];
  const completed: string[] = [];

  for (let pass = 0; pass < maxPasses; pass++) {
    const result = refreshMissions(missions, progress, flags);
    progress = result.progress;
    activated.push(...result.activated);
    completed.push(...result.completed);
    if (result.activated.length === 0 && result.completed.length === 0) {
      return { flags, missions: progress, activated, completed };
    }
    flags = applyEffects(flags, result.effects);
  }

  throw new Error(`Mission state did not settle within ${maxPasses} passes`);
}
