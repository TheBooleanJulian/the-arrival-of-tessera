import { EvidenceListSchema, type Evidence } from '@/data/schemas/evidence';
import { parseContent } from '@/data/schemas/common';

/** Proposed evidence catalogue for the first Eastbank mission; photographs are metadata records, not image blobs. */
const rawEvidence: unknown = [
  {
    id: 'eastbank-old-shopfront',
    status: 'proposed',
    title: 'The old shopfront',
    kind: 'photograph',
    source: 'Joey’s phone camera',
    subjectId: 'eastbank-old-shopfront',
    locationId: 'eastbank',
    observation:
      'A long-established shopfront sits beneath a residential block. Its signage and frontage show years of incremental repair.',
  },
  {
    id: 'eastbank-block-courtyard',
    status: 'proposed',
    title: 'The shared courtyard',
    kind: 'photograph',
    source: 'Joey’s phone camera',
    subjectId: 'eastbank-block-courtyard',
    locationId: 'eastbank',
    observation:
      'The courtyard is used as a shared informal gathering space by residents of the block.',
  },
  {
    id: 'eastbank-resident-memory',
    status: 'proposed',
    title: 'A resident’s memory',
    kind: 'testimony',
    source: 'Conversation with an Eastbank resident',
    subjectId: 'eastbank-second-resident-memory',
    locationId: 'eastbank',
    observation:
      'A resident describes how the courtyard has been used by neighbours over many years.',
  },
];

export const EVIDENCE: readonly Evidence[] = parseContent(
  EvidenceListSchema,
  rawEvidence,
  'evidence content',
);
