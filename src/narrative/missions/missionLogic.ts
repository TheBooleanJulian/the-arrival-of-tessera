import type { Mission, MissionObjectiveTrigger } from '@/data/schemas/mission';
import type { Effect } from '@/data/schemas/narrative';
import { evaluateCondition, type FlagState } from '@/narrative/conditions/evaluateCondition';

export type MissionStatus = 'locked' | 'active' | 'completed';

export interface MissionProgress {
  status: MissionStatus;
  completedObjectiveIds: string[];
}

export type MissionProgressMap = Record<string, MissionProgress>;

export type MissionEvent =
  | { type: 'interact'; targetId: string }
  | { type: 'visit'; targetId: string }
  | { type: 'photograph'; targetId: string }
  | { type: 'collect'; targetId: string }
  | { type: 'investigate'; targetId: string }
  | { type: 'dialogue'; targetId: string }
  | { type: 'return'; targetId: string };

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
  effects: Effect[];
}

function triggerMatches(trigger: MissionObjectiveTrigger, event: MissionEvent): boolean {
  return trigger.type === event.type && trigger.targetId === event.targetId;
}

/** Records one gameplay event against active missions. Repeated events are idempotent. */
export function recordMissionEvent(
  missions: readonly Mission[],
  progress: MissionProgressMap,
  event: MissionEvent,
): MissionProgressMap {
  const next: MissionProgressMap = { ...progress };
  for (const mission of missions) {
    const current = next[mission.id];
    if (!current || current.status !== 'active') continue;
    const completed = new Set(current.completedObjectiveIds);
    for (const objective of mission.objectives) {
      if (completed.has(objective.id) || !objective.trigger) continue;
      if (triggerMatches(objective.trigger, event)) completed.add(objective.id);
    }
    if (completed.size !== current.completedObjectiveIds.length) {
      next[mission.id] = { ...current, completedObjectiveIds: [...completed] };
    }
  }
  return next;
}

/**
 * Pure one-pass refresh. Conditions can complete objectives; event-triggered objectives are
 * recorded by recordMissionEvent. Optional objectives are recorded but do not block completion.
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

    if (
      status === 'locked' &&
      (mission.prerequisites ?? []).every((condition) => evaluateCondition(condition, flags))
    ) {
      status = 'active';
      activated.push(mission.id);
      effects.push(...(mission.onStart ?? []));
    }

    if (status === 'active') {
      for (const objective of mission.objectives) {
        if (
          !done.has(objective.id) &&
          objective.completeWhen &&
          evaluateCondition(objective.completeWhen, flags)
        ) {
          done.add(objective.id);
        }
      }
      if (
        mission.objectives
          .filter((objective) => objective.required !== false)
          .every((objective) => done.has(objective.id))
      ) {
        status = 'completed';
        completed.push(mission.id);
        effects.push(...mission.onComplete);
      }
    }

    next[mission.id] = { status, completedObjectiveIds: [...done] };
  }

  return { progress: next, activated, completed, effects };
}
