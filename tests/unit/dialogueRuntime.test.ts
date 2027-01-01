import { describe, expect, it } from 'vitest';
import { DialogueGraphSchema } from '@/data/schemas/dialogue';
import {
  chooseDialogueOption,
  getDialogueNodeView,
  startDialogue,
} from '@/narrative/dialogue/dialogueRuntime';

const graph = DialogueGraphSchema.parse({
  id: 'eastbank-resident',
  status: 'proposed',
  startNodeId: 'greeting',
  nodes: [
    {
      id: 'greeting',
      speaker: 'eastbank-resident',
      text: 'Could you document the old shopfront?',
      effects: [{ type: 'setFlag', key: 'eastbank.resident.met', value: true }],
      options: [
        {
          id: 'agree',
          text: 'I can help.',
          next: 'request',
          conditions: [{ type: 'flagEquals', key: 'eastbank.resident.met', value: true }],
        },
        {
          id: 'ask-memory',
          text: 'Tell me a memory first.',
          next: 'memory',
          requiresEvidence: ['eastbank-old-shopfront'],
        },
      ],
    },
    {
      id: 'request',
      speaker: 'eastbank-resident',
      text: 'Thank you.',
      next: null,
      options: [{ id: 'finish', text: 'Goodbye.', next: null }],
      effects: [{ type: 'incrementFlag', key: 'eastbank.resident.requests', by: 1 }],
    },
    {
      id: 'memory',
      speaker: 'eastbank-resident',
      text: 'This place has changed.',
      next: null,
    },
  ],
});

describe('dialogue runtime', () => {
  it('applies node entry effects and filters options by flags and evidence', () => {
    const started = startDialogue(graph, {});
    expect(started.flags['eastbank.resident.met']).toBe(true);

    const view = getDialogueNodeView(graph, started.nodeId, started.flags, []);
    expect(view.options.map((option) => option.id)).toEqual(['agree']);
  });

  it('requires evidence before revealing an evidence-gated option', () => {
    const view = getDialogueNodeView(graph, 'greeting', {}, ['eastbank-old-shopfront']);
    expect(view.options.map((option) => option.id)).toContain('ask-memory');
  });

  it('rejects hidden options and applies choice then destination-node effects', () => {
    expect(() => chooseDialogueOption(graph, 'greeting', 'ask-memory', {}, [])).toThrow(
      /unavailable/,
    );

    const result = chooseDialogueOption(
      graph,
      'greeting',
      'agree',
      {
        'eastbank.resident.met': true,
      },
      [],
    );
    expect(result.nextNodeId).toBe('request');
    expect(result.flags['eastbank.resident.requests']).toBe(1);
    expect(result.ended).toBe(false);
  });

  it('ends cleanly when an option has no destination', () => {
    const result = chooseDialogueOption(graph, 'request', 'finish', {}, []);
    expect(result.ended).toBe(true);
    expect(result.nextNodeId).toBeNull();
  });
});
