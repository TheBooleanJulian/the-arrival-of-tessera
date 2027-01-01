import type { Mission } from '@/data/schemas/mission';
import type { MissionProgressMap, MissionStatus } from './missionLogic';

export interface MissionJournalObjective {
  id: string;
  text: string;
  required: boolean;
  completed: boolean;
}

export interface MissionJournalEntry {
  id: string;
  title: string;
  description: string;
  type: 'main' | 'side';
  category?: Mission['category'];
  chapterId?: string;
  status: MissionStatus;
  objectives: MissionJournalObjective[];
  completedRequiredObjectives: number;
  totalRequiredObjectives: number;
}

/** Read-only view model for journal/HUD consumers. */
export function buildMissionJournal(
  definitions: readonly Mission[],
  progress: MissionProgressMap,
): MissionJournalEntry[] {
  return definitions.map((mission) => {
    const state = progress[mission.id] ?? { status: 'locked' as const, completedObjectiveIds: [] };
    const completed = new Set(state.completedObjectiveIds);
    const required = mission.objectives.filter((objective) => objective.required !== false);
    return {
      id: mission.id,
      title: mission.title,
      description: mission.description ?? '',
      type: mission.type ?? 'side',
      ...(mission.category ? { category: mission.category } : {}),
      ...(mission.chapterId ? { chapterId: mission.chapterId } : {}),
      status: state.status,
      objectives: mission.objectives.map((objective) => ({
        id: objective.id,
        text: objective.text,
        required: objective.required !== false,
        completed: completed.has(objective.id),
      })),
      completedRequiredObjectives: required.filter((objective) => completed.has(objective.id))
        .length,
      totalRequiredObjectives: required.length,
    };
  });
}
