import type { Evidence } from '@/data/schemas/evidence';

export interface EvidenceJournalEntry extends Evidence {
  discovered: true;
}

/** Returns only discovered evidence, in authored catalogue order. */
export function buildEvidenceJournal(
  catalogue: readonly Evidence[],
  discoveredEvidenceIds: readonly string[],
): EvidenceJournalEntry[] {
  const discovered = new Set(discoveredEvidenceIds);
  return catalogue
    .filter((evidence) => discovered.has(evidence.id))
    .map((evidence) => ({ ...evidence, discovered: true }));
}
