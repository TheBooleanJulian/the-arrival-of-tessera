import type { Mission } from '@/data/schemas/mission';
import type { Effect } from '@/data/schemas/narrative';
import { evaluateCondition, type FlagState } from '@/narrative/conditions/evaluateCondition';

export type MissionStatus = 'locked' | 'active' | 'completed';

export interface MissionProgress {
  status: MissionStatus;
  completedObjectiveIds: string[];
}

export type MissionProgressMap = Record<string, MissionProgress>;

export function createMissionProgress(missions: readonly Mission[]): MissionProgressMap {
  return Object.fromEntries(
    missions.map((mission) => [
      mission.id,
      { status: 'locked', completedObjectiveIds: [] } satisfies MissionProgress,
    ]),
  );
}

export interface MissionRefreshResult {
  progress: MissionProgressMap;
  activated: string[];
  completed: string[];
  /** Effects of missions that completed in this pass. The caller applies them to flags. */
  effects: Effect[];
}

/**
 * Pure: one pass over the missions in content order. A locked mission activates when its
 * prerequisites hold. An active mission records each objective whose condition now holds, and
 * completes when every objective is recorded. Completed missions never reopen.
 */
export function refreshMissions(
  missions: readonly Mission[],
  progress: MissionProgressMap,
  flags: FlagState,
): MissionRefreshResult {
  const next: MissionProgressMap = { ...progress };
  const activated: string[] = [];
  const completed: string[] = [];
  const effects: Effect[] = [];

  for (const mission of missions) {
    const current: MissionProgress = next[mission.id] ?? {
      status: 'locked',
      completedObjectiveIds: [],
    };
    if (current.status === 'completed') continue;

    let status: MissionStatus = current.status;
    const done = new Set(current.completedObjectiveIds);

    if (status === 'locked' && mission.prerequisites.every((c) => evaluateCondition(c, flags))) {
      status = 'active';
      activated.push(mission.id);
    }

    if (status === 'active') {
      for (const objective of mission.objectives) {
        if (!done.has(objective.id) && evaluateCondition(objective.completeWhen, flags)) {
          done.add(objective.id);
        }
      }
      if (mission.objectives.every((objective) => done.has(objective.id))) {
        status = 'completed';
        completed.push(mission.id);
        effects.push(...mission.onComplete);
      }
    }

    next[mission.id] = { status, completedObjectiveIds: [...done] };
  }

  return { progress: next, activated, completed, effects };
}
