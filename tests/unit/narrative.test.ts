import { describe, expect, it } from 'vitest';
import type { Condition } from '@/data/schemas/narrative';
import type { DialogueGraph } from '@/data/schemas/dialogue';
import type { Mission } from '@/data/schemas/mission';
import { evaluateCondition } from '@/narrative/conditions/evaluateCondition';
import { applyEffect, applyEffects } from '@/narrative/flags/applyEffects';
import { validateDialogueGraph } from '@/narrative/dialogue/validateDialogueGraph';
import { createMissionProgress, refreshMissions } from '@/narrative/missions/missionLogic';
import { advanceNarrative } from '@/narrative/state/advanceNarrative';
import { applyDistrictDelta, bandOf } from '@/world/districts/districtState';
import type { DistrictState } from '@/data/schemas/district';

describe('conditions', () => {
  const flags = { 'eastbank.seen': true, 'trust.score': 3, name: 'Joey' };

  it('compares flags by equality and numeric threshold', () => {
    expect(
      evaluateCondition({ type: 'flagEquals', key: 'eastbank.seen', value: true }, flags),
    ).toBe(true);
    expect(evaluateCondition({ type: 'flagAtLeast', key: 'trust.score', value: 3 }, flags)).toBe(
      true,
    );
    expect(evaluateCondition({ type: 'flagAtLeast', key: 'name', value: 1 }, flags)).toBe(false);
  });

  it('treats unset flags as not equal and not at least', () => {
    expect(evaluateCondition({ type: 'flagEquals', key: 'missing', value: false }, {})).toBe(false);
    expect(evaluateCondition({ type: 'flagAtLeast', key: 'missing', value: 0 }, {})).toBe(false);
  });

  it('combines conditions with all, any and not; empty all is true, empty any is false', () => {
    const yes: Condition = { type: 'flagEquals', key: 'eastbank.seen', value: true };
    const no: Condition = { type: 'flagEquals', key: 'eastbank.seen', value: false };
    expect(evaluateCondition({ type: 'all', conditions: [yes, no] }, flags)).toBe(false);
    expect(evaluateCondition({ type: 'any', conditions: [yes, no] }, flags)).toBe(true);
    expect(evaluateCondition({ type: 'not', condition: no }, flags)).toBe(true);
    expect(evaluateCondition({ type: 'all', conditions: [] }, flags)).toBe(true);
    expect(evaluateCondition({ type: 'any', conditions: [] }, flags)).toBe(false);
  });
});

describe('effects', () => {
  it('sets and increments flags without mutating the input', () => {
    const before = { a: 1 };
    const after = applyEffects(before, [
      { type: 'setFlag', key: 'b', value: 'yes' },
      { type: 'incrementFlag', key: 'a', by: 2 },
    ]);
    expect(after).toEqual({ a: 3, b: 'yes' });
    expect(before).toEqual({ a: 1 });
  });

  it('starts an unset numeric flag from zero', () => {
    expect(applyEffect({}, { type: 'incrementFlag', key: 'count', by: 1 })).toEqual({ count: 1 });
  });
});

const graph = (overrides: Partial<DialogueGraph> = {}): DialogueGraph => ({
  id: 'test-graph',
  status: 'placeholder',
  startNodeId: 'start',
  nodes: [
    {
      id: 'start',
      speaker: 'joey-tan',
      text: 'Hello.',
      next: null,
      options: [
        { id: 'yes', text: 'Yes', next: 'end', conditions: [], requiresEvidence: [], effects: [] },
        {
          id: 'loop',
          text: 'Again',
          next: 'start',
          conditions: [],
          requiresEvidence: [],
          effects: [],
        },
      ],
      effects: [],
    },
    { id: 'end', speaker: null, text: 'Done.', next: null, options: [], effects: [] },
  ],
  ...overrides,
});

describe('dialogue graph validation', () => {
  const known = new Set(['joey-tan']);

  it('accepts a well-formed graph, including an intentional loop', () => {
    expect(validateDialogueGraph(graph(), known)).toEqual([]);
  });

  it('reports a missing start node and dangling targets as errors', () => {
    const issues = validateDialogueGraph(graph({ startNodeId: 'nope' }), known);
    expect(issues.some((i) => i.severity === 'error' && i.message.includes('start node'))).toBe(
      true,
    );

    const dangling = graph();
    const first = dangling.nodes[0];
    if (!first) throw new Error('fixture missing');
    first.options[0] = { ...first.options[0]!, next: 'ghost' };
    expect(validateDialogueGraph(dangling, known).some((i) => i.message.includes('ghost'))).toBe(
      true,
    );
  });

  it('reports an unknown speaker', () => {
    const issues = validateDialogueGraph(graph(), new Set<string>());
    expect(issues.some((i) => i.message.includes('unknown speaker'))).toBe(true);
  });

  it('warns about nodes that cannot be reached', () => {
    const orphan = graph();
    orphan.nodes.push({
      id: 'orphan',
      speaker: null,
      text: 'Lost.',
      next: null,
      options: [],
      effects: [],
    });
    const issues = validateDialogueGraph(orphan, known);
    expect(issues).toEqual([{ severity: 'warning', message: 'node "orphan" is unreachable' }]);
  });
});

const missions: Mission[] = [
  {
    id: 'first-photo',
    status: 'placeholder',
    title: 'Take a photo',
    prerequisites: [],
    objectives: [
      {
        id: 'shoot',
        text: 'Photograph the anomaly',
        completeWhen: { type: 'flagEquals', key: 'photo.taken', value: true },
      },
    ],
    onComplete: [{ type: 'setFlag', key: 'first-photo.done', value: true }],
  },
  {
    id: 'follow-up',
    status: 'placeholder',
    title: 'Follow up',
    prerequisites: [{ type: 'flagEquals', key: 'first-photo.done', value: true }],
    objectives: [
      {
        id: 'report',
        text: 'Report it',
        completeWhen: { type: 'flagEquals', key: 'report.filed', value: true },
      },
    ],
    onComplete: [],
  },
];

describe('mission progression', () => {
  it('activates a mission only when its prerequisites hold', () => {
    const start = createMissionProgress(missions);
    const result = refreshMissions(missions, start, {});
    // "first-photo" has no prerequisites, so it starts at once. "follow-up" waits for it.
    expect(result.progress['first-photo']?.status).toBe('active');
    expect(result.progress['follow-up']?.status).toBe('locked');
  });

  it('completes a mission when every objective condition holds and emits its effects', () => {
    const result = refreshMissions(missions, createMissionProgress(missions), {
      'photo.taken': true,
    });
    expect(result.activated).toEqual(['first-photo']);
    expect(result.completed).toEqual(['first-photo']);
    expect(result.effects).toEqual([{ type: 'setFlag', key: 'first-photo.done', value: true }]);
  });

  it('chains missions within one advance and never reopens a completed mission', () => {
    const settled = advanceNarrative(missions, {
      flags: { 'photo.taken': true },
      missions: createMissionProgress(missions),
    });
    expect(settled.missions['first-photo']?.status).toBe('completed');
    expect(settled.missions['follow-up']?.status).toBe('active');
    expect(settled.completed).toEqual(['first-photo']);

    const again = advanceNarrative(missions, settled);
    expect(again.completed).toEqual([]);
    expect(again.activated).toEqual([]);
  });

  it('settles a chain declared in reverse order, longer than any fixed pass count', () => {
    // Mission i needs mission i-1 done. Listing them last-first forces one pass per link.
    const chainLength = 30;
    const chain: Mission[] = Array.from({ length: chainLength }, (_, index) => ({
      id: `link-${index}`,
      status: 'placeholder' as const,
      title: `Link ${index}`,
      prerequisites:
        index === 0
          ? []
          : [{ type: 'flagEquals' as const, key: `link-${index - 1}.done`, value: true }],
      objectives: [
        {
          id: 'finish',
          text: 'Finish',
          completeWhen: { type: 'flagEquals' as const, key: 'go', value: true },
        },
      ],
      onComplete: [{ type: 'setFlag' as const, key: `link-${index}.done`, value: true }],
    }));
    const reversed = [...chain].reverse();

    const result = advanceNarrative(reversed, {
      flags: { go: true },
      missions: createMissionProgress(reversed),
    });

    expect(result.completed).toHaveLength(chainLength);
    expect(result.missions[`link-${chainLength - 1}`]?.status).toBe('completed');
  });
});

describe('district state', () => {
  const state: DistrictState = {
    adoption: 50,
    publicTrust: 50,
    economicHealth: 50,
    socialCohesion: 50,
    infrastructureStability: 50,
  };

  it('reads values as low, mid or high at the named thresholds', () => {
    expect(bandOf(0)).toBe('low');
    expect(bandOf(33)).toBe('low');
    expect(bandOf(34)).toBe('mid');
    expect(bandOf(66)).toBe('mid');
    expect(bandOf(67)).toBe('high');
    expect(bandOf(100)).toBe('high');
  });

  it('clamps a district variable to 0–100 when applying a delta', () => {
    expect(applyDistrictDelta(state, 'publicTrust', 80).publicTrust).toBe(100);
    expect(applyDistrictDelta(state, 'publicTrust', -80).publicTrust).toBe(0);
    expect(state.publicTrust).toBe(50);
  });
});
