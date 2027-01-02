import { EvidenceListSchema, type Evidence } from '../schemas/evidence';
import { parseContent } from '../schemas/common';

/**
 * Evidence records for the development test scene only. Every entry is placeholder content and
 * must not ship as canon. The observation is what was recorded; the interpretation is the player's
 * reading of it, and it never proves anything by itself.
 */
const rawEvidence: unknown = [
  {
    id: 'dev-instrument-reading',
    status: 'placeholder',
    title: 'Instrument reading (placeholder)',
    kind: 'observation',
    source: 'Test scene instrument',
    observation: 'A placeholder reading on the test instrument. It is not data.',
    interpretation: 'Placeholder interpretation. It does not establish anything.',
    confidence: 'low',
  },
];

export const EVIDENCE: readonly Evidence[] = parseContent(
  EvidenceListSchema,
  rawEvidence,
  'evidence content',
);

export const EVIDENCE_BY_ID: ReadonlyMap<string, Evidence> = new Map(
  EVIDENCE.map((entry) => [entry.id, entry]),
);
