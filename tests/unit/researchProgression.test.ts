import { describe, expect, it } from 'vitest';
import {
  CapabilitySchema,
  ResearchHypothesisSchema,
  ResearchRecordSchema,
} from '@/data/schemas/research';
import {
  acceptHypothesis,
  canAcceptHypothesis,
  EMPTY_RESEARCH_STATE,
  reachCapability,
  reviewResearchRecord,
} from '@/narrative/research/researchProgression';

const records = [
  ResearchRecordSchema.parse({
    id: 'northpoint-run',
    status: 'proposed',
    title: 'Initial run',
    stage: 'measurement',
    sourceId: 'northpoint-lab',
    method: 'Interferometry',
    observation: 'A repeatable residual appears.',
    uncertainty: 'Calibration sources remain under review.',
    independent: false,
  }),
  ResearchRecordSchema.parse({
    id: 'external-run',
    status: 'proposed',
    title: 'Independent run',
    stage: 'replication',
    sourceId: 'external-institute',
    method: 'Independent optical procedure',
    observation: 'A compatible residual appears.',
    uncertainty: 'Interpretation remains contested.',
    independent: true,
  }),
];
const hypothesis = ResearchHypothesisSchema.parse({
  id: 'extra-coordinate',
  status: 'proposed',
  title: 'Additional coordinate model',
  explanation: 'An additional coordinate predicts the residual pattern.',
  requiredEvidenceIds: ['northpoint-run', 'external-run'],
  requiredIndependentSources: 1,
});

describe('research progression', () => {
  it('does not accept a hypothesis before cited records are reviewed', () => {
    expect(canAcceptHypothesis(EMPTY_RESEARCH_STATE, hypothesis, records)).toBe(false);
    const reviewed = reviewResearchRecord(
      reviewResearchRecord(EMPTY_RESEARCH_STATE, records[0]!),
      records[1]!,
    );
    expect(canAcceptHypothesis(reviewed, hypothesis, records)).toBe(true);
    expect(acceptHypothesis(reviewed, hypothesis, records).acceptedHypothesisIds).toEqual([
      'extra-coordinate',
    ]);
  });
  it('does not expose future traversal as a 2042 capability', () => {
    const traversal = CapabilitySchema.parse({
      id: 'spatial-traversal',
      status: 'proposed',
      title: 'Spatial traversal',
      stage: 'future-research',
      constraints: ['Stable macroscopic coupling is unavailable.'],
      availableIn2042: false,
    });
    expect(reachCapability(EMPTY_RESEARCH_STATE, traversal)).toBe(EMPTY_RESEARCH_STATE);
    expect(() => CapabilitySchema.parse({ ...traversal, availableIn2042: true })).toThrow();
  });
});
