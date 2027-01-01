import type {
  ResearchHypothesis,
  ResearchRecord,
  TesseraCapability,
} from '@/data/schemas/research';

export interface ResearchState {
  reviewedRecordIds: string[];
  acceptedHypothesisIds: string[];
  reachedCapabilityIds: string[];
}
export const EMPTY_RESEARCH_STATE: ResearchState = {
  reviewedRecordIds: [],
  acceptedHypothesisIds: [],
  reachedCapabilityIds: [],
};

export function reviewResearchRecord(state: ResearchState, record: ResearchRecord): ResearchState {
  if (state.reviewedRecordIds.includes(record.id)) return state;
  return { ...state, reviewedRecordIds: [...state.reviewedRecordIds, record.id] };
}

/** Acceptance requires every cited record to be reviewed and enough independent sources. */
export function canAcceptHypothesis(
  state: ResearchState,
  hypothesis: ResearchHypothesis,
  records: readonly ResearchRecord[],
): boolean {
  const evidence = hypothesis.requiredEvidenceIds.map((id) =>
    records.find((record) => record.id === id),
  );
  if (evidence.some((record) => !record || !state.reviewedRecordIds.includes(record.id)))
    return false;
  const independentSources = new Set(
    evidence.filter((record) => record?.independent).map((record) => record?.sourceId),
  );
  return independentSources.size >= hypothesis.requiredIndependentSources;
}
export function acceptHypothesis(
  state: ResearchState,
  hypothesis: ResearchHypothesis,
  records: readonly ResearchRecord[],
): ResearchState {
  if (
    state.acceptedHypothesisIds.includes(hypothesis.id) ||
    !canAcceptHypothesis(state, hypothesis, records)
  )
    return state;
  return { ...state, acceptedHypothesisIds: [...state.acceptedHypothesisIds, hypothesis.id] };
}
export function reachCapability(
  state: ResearchState,
  capability: TesseraCapability,
): ResearchState {
  if (
    !capability.availableIn2042 ||
    capability.stage === 'future-research' ||
    state.reachedCapabilityIds.includes(capability.id)
  )
    return state;
  return { ...state, reachedCapabilityIds: [...state.reachedCapabilityIds, capability.id] };
}
