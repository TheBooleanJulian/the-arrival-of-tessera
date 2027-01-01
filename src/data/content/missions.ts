import { MissionListSchema, type Mission } from '@/data/schemas/mission';
import { parseContent } from '@/data/schemas/common';

/**
 * First authored mission used to exercise the framework.
 * Status remains proposed until narrative review and the Eastbank slice implementation.
 */
const rawMissions: unknown = [
  {
    id: 'proof-of-change',
    status: 'proposed',
    type: 'side',
    category: 'photography',
    chapterId: 'prologue',
    title: 'Proof of Change',
    description:
      'A neighbour asks Joey to document the places and details that may disappear as Eastbank changes.',
    locations: ['eastbank'],
    characters: ['joey-tan'],
    prerequisites: [],
    objectives: [
      {
        id: 'speak-with-resident',
        text: 'Speak with the resident who made the request.',
        required: true,
        trigger: { type: 'interact', targetId: 'eastbank-resident' },
      },
      {
        id: 'photograph-old-shopfront',
        text: 'Photograph the old shopfront.',
        required: true,
        trigger: { type: 'photograph', targetId: 'eastbank-old-shopfront' },
      },
      {
        id: 'photograph-block-courtyard',
        text: 'Photograph the shared courtyard.',
        required: true,
        trigger: { type: 'photograph', targetId: 'eastbank-block-courtyard' },
      },
      {
        id: 'record-resident-memory',
        text: 'Record another resident’s memory of the neighbourhood.',
        required: false,
        trigger: { type: 'dialogue', targetId: 'eastbank-second-resident-memory' },
      },
      {
        id: 'return-photographs',
        text: 'Return to the resident with the photographs.',
        required: true,
        trigger: { type: 'return', targetId: 'eastbank-resident' },
      },
    ],
    onStart: [{ type: 'setFlag', key: 'mission.proof-of-change.started', value: true }],
    onComplete: [{ type: 'setFlag', key: 'mission.proof-of-change.completed', value: true }],
  },
];

export const MISSIONS: readonly Mission[] = parseContent(
  MissionListSchema,
  rawMissions,
  'mission content',
);
