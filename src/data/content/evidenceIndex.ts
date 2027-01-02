import type { Evidence } from '@/data/schemas/evidence';
import { parseContent } from '@/data/schemas/common';
import { EvidenceListSchema } from '@/data/schemas/evidence';
import { EVIDENCE } from './evidence';

/**
 * Evidence the development test scene refers to. Placeholder content, not canon. It lives apart
 * from the Eastbank catalogue so the test scene never adds story records to it.
 */
const rawTestSceneEvidence: unknown = [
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

const TEST_SCENE_EVIDENCE: readonly Evidence[] = parseContent(
  EvidenceListSchema,
  rawTestSceneEvidence,
  'test scene evidence',
);

/** Every evidence record the game can refer to, by id. Ids must not collide between the two lists. */
export const EVIDENCE_BY_ID: ReadonlyMap<string, Evidence> = new Map(
  [...EVIDENCE, ...TEST_SCENE_EVIDENCE].map((entry) => [entry.id, entry]),
);
