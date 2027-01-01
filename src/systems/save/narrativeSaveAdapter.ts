import type { GameSave } from './saveSchema';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';

/** Copies narrative progress into a save without mutating the supplied save or snapshot. */
export function withNarrativeSnapshot(save: GameSave, narrative: NarrativeSnapshot): GameSave {
  const entries = Object.entries(narrative.missions);
  return {
    ...save,
    narrativeFlags: { ...narrative.flags },
    missionProgress: Object.fromEntries(
      entries.map(([id, progress]) => [
        id,
        { status: progress.status, completedObjectiveIds: [...progress.completedObjectiveIds] },
      ]),
    ),
    progression: {
      ...save.progression,
      completedMissionIds: entries
        .filter(([, progress]) => progress.status === 'completed')
        .map(([id]) => id),
      activeMissionIds: entries
        .filter(([, progress]) => progress.status === 'active')
        .map(([id]) => id),
    },
    discoveredEvidenceIds: [...narrative.discoveredEvidenceIds],
  };
}

/** Restores the narrative slice from a validated save. */
export function narrativeSnapshotFromSave(save: GameSave): NarrativeSnapshot {
  return {
    flags: { ...save.narrativeFlags },
    missions: Object.fromEntries(
      Object.entries(save.missionProgress).map(([id, progress]) => [
        id,
        { status: progress.status, completedObjectiveIds: [...progress.completedObjectiveIds] },
      ]),
    ),
    discoveredEvidenceIds: [...save.discoveredEvidenceIds],
  };
}
