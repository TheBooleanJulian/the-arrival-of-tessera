import { describe, expect, it } from 'vitest';
import { MissionListSchema, type Mission } from '@/data/schemas/mission';
import {
  createMissionProgress,
  recordMissionEvent,
  refreshMissions,
} from '@/narrative/missions/missionLogic';
import { buildMissionJournal } from '@/narrative/missions/missionJournal';
import { useNarrativeStore } from '@/narrative/state/narrativeStore';
import { MISSIONS } from '@/data/content/missions';

const proofOfChange: Mission = {
  id: 'proof-of-change',
  status: 'proposed',
  type: 'side',
  category: 'photography',
  chapterId: 'act-2',
  title: 'Proof of Change',
  description: 'Document an Eastbank neighbourhood before redevelopment.',
  locations: ['eastbank'],
  characters: ['joey-tan'],
  prerequisites: [],
  objectives: [
    {
      id: 'meet-resident',
      text: 'Meet the resident',
      required: true,
      trigger: { type: 'interact', targetId: 'eastbank-resident' },
    },
    {
      id: 'photograph-locations',
      text: 'Photograph the three requested locations',
      required: true,
      trigger: { type: 'photograph', targetId: 'requested-location-set' },
    },
    {
      id: 'interview-second-resident',
      text: 'Interview another resident',
      required: false,
      trigger: { type: 'dialogue', targetId: 'second-resident' },
    },
  ],
  onStart: [{ type: 'setFlag', key: 'mission.proof-of-change.started', value: true }],
  onComplete: [{ type: 'setFlag', key: 'mission.proof-of-change.completed', value: true }],
};

describe('mission framework schema', () => {
  it('loads the authored Proof of Change mission as validated proposed content', () => {
    expect(MISSIONS).toHaveLength(1);
    expect(MISSIONS[0]?.id).toBe('proof-of-change');
    expect(MissionListSchema.safeParse(MISSIONS).success).toBe(true);
  });

  it('validates typed mission metadata and event-driven objectives', () => {
    expect(MissionListSchema.safeParse([proofOfChange]).success).toBe(true);
  });

  it('rejects duplicate objective ids and missions with only optional objectives', () => {
    const duplicate = {
      ...proofOfChange,
      objectives: [proofOfChange.objectives[0], proofOfChange.objectives[0]],
    };
    expect(MissionListSchema.safeParse([duplicate]).success).toBe(false);

    const optionalOnly = {
      ...proofOfChange,
      objectives: proofOfChange.objectives.map((objective) => ({ ...objective, required: false })),
    };
    expect(MissionListSchema.safeParse([optionalOnly]).success).toBe(false);
  });

  it('rejects objectives without a trigger or condition', () => {
    const invalid = {
      ...proofOfChange,
      objectives: [{ id: 'empty-objective', text: 'Do something' }],
    };
    expect(MissionListSchema.safeParse([invalid]).success).toBe(false);
  });
});

describe('event-driven mission progression', () => {
  it('records matching events only for active missions and ignores duplicate events', () => {
    const initial = createMissionProgress([proofOfChange]);
    const active = {
      ...initial,
      'proof-of-change': { status: 'active' as const, completedObjectiveIds: [] },
    };
    const once = recordMissionEvent([proofOfChange], active, {
      type: 'interact',
      targetId: 'eastbank-resident',
    });
    const twice = recordMissionEvent([proofOfChange], once, {
      type: 'interact',
      targetId: 'eastbank-resident',
    });

    expect(once['proof-of-change']?.completedObjectiveIds).toEqual(['meet-resident']);
    expect(twice['proof-of-change']?.completedObjectiveIds).toEqual(['meet-resident']);
    expect(
      recordMissionEvent([proofOfChange], initial, {
        type: 'interact',
        targetId: 'eastbank-resident',
      }),
    ).toEqual(initial);
  });

  it('does not let optional objectives block mission completion', () => {
    const initial = createMissionProgress([proofOfChange]);
    const activated = refreshMissions([proofOfChange], initial, {});
    const afterMeeting = recordMissionEvent([proofOfChange], activated.progress, {
      type: 'interact',
      targetId: 'eastbank-resident',
    });
    const afterPhotos = recordMissionEvent([proofOfChange], afterMeeting, {
      type: 'photograph',
      targetId: 'requested-location-set',
    });
    const completed = refreshMissions([proofOfChange], afterPhotos, {});

    expect(completed.completed).toEqual(['proof-of-change']);
    expect(completed.progress['proof-of-change']?.status).toBe('completed');
    expect(completed.progress['proof-of-change']?.completedObjectiveIds).not.toContain(
      'interview-second-resident',
    );
    expect(completed.effects).toEqual([
      { type: 'setFlag', key: 'mission.proof-of-change.completed', value: true },
    ]);
  });

  it('exposes a read-only journal model with required and optional objective state', () => {
    const progress = {
      'proof-of-change': {
        status: 'active' as const,
        completedObjectiveIds: ['meet-resident'],
      },
    };
    const [entry] = buildMissionJournal([proofOfChange], progress);

    expect(entry).toMatchObject({
      id: 'proof-of-change',
      type: 'side',
      category: 'photography',
      status: 'active',
      completedRequiredObjectives: 1,
      totalRequiredObjectives: 2,
    });
    expect(entry?.objectives).toEqual([
      { id: 'meet-resident', text: 'Meet the resident', required: true, completed: true },
      {
        id: 'photograph-locations',
        text: 'Photograph the three requested locations',
        required: true,
        completed: false,
      },
      {
        id: 'interview-second-resident',
        text: 'Interview another resident',
        required: false,
        completed: false,
      },
    ]);
  });
});

describe('Proof of Change narrative-store integration', () => {
  it('activates, records the requested photographs and completes with an optional memory left undone', () => {
    const store = useNarrativeStore.getState();
    store.reset();

    store.advanceMissions(MISSIONS);
    expect(useNarrativeStore.getState().missions['proof-of-change']?.status).toBe('active');
    expect(useNarrativeStore.getState().flags['mission.proof-of-change.started']).toBe(true);

    useNarrativeStore
      .getState()
      .handleMissionEvent({ type: 'interact', targetId: 'eastbank-resident' }, MISSIONS);
    useNarrativeStore
      .getState()
      .handleMissionEvent({ type: 'photograph', targetId: 'eastbank-old-shopfront' }, MISSIONS);
    useNarrativeStore
      .getState()
      .handleMissionEvent({ type: 'photograph', targetId: 'eastbank-block-courtyard' }, MISSIONS);
    const result = useNarrativeStore
      .getState()
      .handleMissionEvent({ type: 'return', targetId: 'eastbank-resident' }, MISSIONS);

    expect(result.completed).toEqual(['proof-of-change']);
    expect(useNarrativeStore.getState().missions['proof-of-change']?.status).toBe('completed');
    expect(useNarrativeStore.getState().missions['proof-of-change']?.completedObjectiveIds).toEqual(
      [
        'speak-with-resident',
        'photograph-old-shopfront',
        'photograph-block-courtyard',
        'return-photographs',
      ],
    );
    expect(useNarrativeStore.getState().flags['mission.proof-of-change.completed']).toBe(true);
    store.reset();
  });
});
