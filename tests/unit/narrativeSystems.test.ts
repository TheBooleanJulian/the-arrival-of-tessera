import { describe, expect, it } from 'vitest';
import {
  applyRelationshipDelta,
  relationshipBand,
} from '@/narrative/relationships/relationshipLogic';
import { applyDistrictDelta } from '@/world/districts/districtState';
import { INITIAL_DISTRICT_STATES } from '@/world/state/worldStateStore';
import { EVIDENCE } from '@/data/content/evidence';
import { buildEvidenceJournal } from '@/narrative/evidence/evidenceJournal';

describe('relationship state', () => {
  it('updates one relationship dimension without mutating the input', () => {
    const initial = {};
    const next = applyRelationshipDelta(initial, 'eastbank-resident', 'trust', 12);
    expect(next['eastbank-resident']).toEqual({
      trust: 12,
      respect: 0,
      cooperation: 0,
      closeness: 0,
    });
    expect(initial).toEqual({});
  });

  it('clamps values to the authored range and keeps dimensions independent', () => {
    const start = {
      'eastbank-resident': { trust: 96, respect: -10, cooperation: 0, closeness: 5 },
    };
    const next = applyRelationshipDelta(start, 'eastbank-resident', 'trust', 20);
    expect(next['eastbank-resident']?.trust).toBe(100);
    expect(next['eastbank-resident']?.respect).toBe(-10);
    expect(relationshipBand(-34)).toBe('strained');
    expect(relationshipBand(0)).toBe('neutral');
    expect(relationshipBand(34)).toBe('positive');
  });

  it('rejects non-finite relationship changes', () => {
    expect(() => applyRelationshipDelta({}, 'resident', 'trust', Number.NaN)).toThrow();
  });
});

describe('district state', () => {
  it('provides all five districts and clamps authored deltas', () => {
    expect(Object.keys(INITIAL_DISTRICT_STATES)).toHaveLength(5);
    const updated = applyDistrictDelta(INITIAL_DISTRICT_STATES.eastbank, 'publicTrust', -80);
    expect(updated.publicTrust).toBe(0);
    expect(INITIAL_DISTRICT_STATES.eastbank.publicTrust).toBe(50);
  });
});

describe('evidence journal', () => {
  it('shows only discovered evidence and keeps observation separate from interpretation', () => {
    const entries = buildEvidenceJournal(EVIDENCE, ['eastbank-old-shopfront']);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: 'eastbank-old-shopfront',
      kind: 'photograph',
      discovered: true,
    });
    expect(entries[0]?.observation).toContain('shopfront');
    expect(entries[0]?.interpretation).toBeUndefined();
  });
});
