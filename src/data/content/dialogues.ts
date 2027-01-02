import { z } from 'zod';
import { DialogueGraphSchema, type DialogueGraph } from '../schemas/dialogue';
import { parseContent } from '../schemas/common';

/**
 * Dialogue for the development test scene only. Placeholder text, not canon. The real conversations
 * are scripted in a later milestone. Structure and references are checked by
 * `buildDialogueRegistry` (narrative layer) when a session starts, so a broken graph fails there.
 */
const rawGraphs: unknown = [
  {
    id: 'dev-guide',
    status: 'placeholder',
    startNodeId: 'greeting',
    nodes: [
      {
        id: 'greeting',
        speaker: null,
        text: 'Placeholder conversation. Choose a reply below.',
        options: [
          {
            id: 'ask',
            text: 'Ask what this is.',
            next: 'explain',
            effects: [{ type: 'setFlag', key: 'dev.asked-about-test', value: true }],
          },
          { id: 'leave', text: 'Leave.', next: null, effects: [] },
        ],
      },
      {
        id: 'explain',
        speaker: null,
        text: 'This is the technical test scene. Nothing here is story content.',
        next: null,
        effects: [{ type: 'setFlag', key: 'dev.conversation-finished', value: true }],
      },
    ],
  },
];

export const DIALOGUE_GRAPH_LIST: readonly DialogueGraph[] = parseContent(
  z.array(DialogueGraphSchema),
  rawGraphs,
  'dialogue content',
);
