import { describe, expect, it } from 'vitest';
import type { ContentRegistry } from '@/data/content/contentRegistry';
import { validateContentRegistry } from '@/data/content/contentRegistry';
import { CHARACTERS } from '@/data/content/characters';
import { DISTRICT_WORLDS } from '@/data/content/districtWorlds';
import { EVIDENCE } from '@/data/content/evidence';
import { MISSIONS } from '@/data/content/missions';

const base: ContentRegistry = {
  characters: CHARACTERS,
  districts: DISTRICT_WORLDS,
  evidence: EVIDENCE,
  missions: MISSIONS,
};

describe('content registry validation', () => {
  it('accepts the current proposed content catalogue', () => {
    expect(validateContentRegistry(base)).toEqual([]);
  });

  it('reports duplicate IDs and missing character, district and evidence references', () => {
    const diagnostics = validateContentRegistry({
      ...base,
      characters: [...CHARACTERS, CHARACTERS[0]!],
      missions: [
        {
          ...MISSIONS[0]!,
          characters: ['missing-character'],
          locations: ['missing-district'],
          objectives: [
            {
              id: 'photo-missing',
              text: 'Take a missing photo',
              trigger: { type: 'photograph', targetId: 'missing-subject' },
            },
          ],
        },
      ],
    });
    expect(diagnostics.map((entry) => entry.code)).toEqual(
      expect.arrayContaining([
        'duplicate-id',
        'missing-character',
        'missing-district',
        'missing-evidence',
      ]),
    );
  });

  it('reports unknown mission dependencies and dependency cycles', () => {
    const diagnostics = validateContentRegistry({
      ...base,
      missionDependencies: {
        'proof-of-change': ['missing-mission'],
        'second-mission': ['proof-of-change'],
        'proof-of-change-copy': ['second-mission'],
      },
    });
    expect(diagnostics.some((entry) => entry.code === 'missing-mission')).toBe(true);
    expect(diagnostics.some((entry) => entry.code === 'dependency-cycle')).toBe(false);
    const cyclic = validateContentRegistry({
      ...base,
      missionDependencies: {
        'proof-of-change': ['second-mission'],
        'second-mission': ['proof-of-change'],
      },
      missions: [...MISSIONS, { ...MISSIONS[0]!, id: 'second-mission' }],
    });
    expect(cyclic.some((entry) => entry.code === 'dependency-cycle')).toBe(true);
  });
});
