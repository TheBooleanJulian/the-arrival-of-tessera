import type { ResearchState } from '@/narrative/research/researchProgression';
import type { GameSave } from './saveSchema';

export function withResearchState(save: GameSave, research: ResearchState): GameSave {
  return {
    ...save,
    researchProgress: {
      reviewedRecordIds: [...research.reviewedRecordIds],
      acceptedHypothesisIds: [...research.acceptedHypothesisIds],
      reachedCapabilityIds: [...research.reachedCapabilityIds],
    },
  };
}

export function researchStateFromSave(save: GameSave): ResearchState {
  return {
    reviewedRecordIds: [...save.researchProgress.reviewedRecordIds],
    acceptedHypothesisIds: [...save.researchProgress.acceptedHypothesisIds],
    reachedCapabilityIds: [...save.researchProgress.reachedCapabilityIds],
  };
}
