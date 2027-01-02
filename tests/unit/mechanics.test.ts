import { describe, expect, it } from 'vitest';
import { DIALOGUE_GRAPH_LIST } from '@/data/content/dialogues';
import { EVIDENCE_BY_ID } from '@/data/content/evidenceIndex';
import type { ActionId } from '@/data/schemas/input';
import { TEST_SCENE_INTERACTABLES, TEST_SCENE_SPAWN } from '@/world/environment/DevTestScene';
import {
  MechanicsController,
  type MechanicsDeps,
  type MechanicsView,
  type Photo,
  type PlayerFrame,
} from '@/gameplay/session/mechanics';
import { buildDialogueRegistry } from '@/narrative/dialogue/registry';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';

const START: PlayerFrame = { position: TEST_SCENE_SPAWN, yawRadians: 0 };
/** Facing +Z, away from the instrument and the guide, which both sit toward -Z. */
const FACING_AWAY: PlayerFrame = { position: TEST_SCENE_SPAWN, yawRadians: Math.PI };
const FAR_AWAY: PlayerFrame = { position: [0, 0.9, -20], yawRadians: 0 };
const DIALOGUES = buildDialogueRegistry(DIALOGUE_GRAPH_LIST, new Set());
const MESSAGE_MS = 4000;

function emptySnapshot(): NarrativeSnapshot {
  return { flags: {}, missions: {}, discoveredEvidenceIds: [] };
}

function harness() {
  let snapshot = emptySnapshot();
  let photos: Photo[] = [];
  let clock = Date.parse('2027-01-02T09:00:00.000Z');
  const views: MechanicsView[] = [];
  const deps: MechanicsDeps = {
    dialogues: DIALOGUES,
    evidence: EVIDENCE_BY_ID,
    missions: [],
    narrative: {
      read: () => snapshot,
      write: (next) => {
        snapshot = next;
      },
    },
    photos: {
      read: () => photos,
      write: (next) => {
        photos = [...next];
      },
    },
    keyName: (action: ActionId) => {
      if (action === 'interact') return 'E';
      if (action === 'capturePhoto') return 'F';
      return action;
    },
    now: () => new Date(clock),
    onAutosave: () => undefined,
    onView: (view) => {
      views.push(view);
    },
  };
  const mechanics = new MechanicsController(deps);
  return {
    mechanics,
    views,
    snapshot: () => snapshot,
    photos: () => photos,
    advance: (ms: number) => {
      clock += ms;
    },
    step: (pressed: ActionId[] = [], frame: PlayerFrame = START) => {
      mechanics.update(new Set(pressed), frame, TEST_SCENE_INTERACTABLES);
    },
    latest: (): MechanicsView => {
      const view = views.at(-1);
      if (!view) throw new Error('No view was published');
      return view;
    },
  };
}

describe('placeholder scene content', () => {
  it('points every test-scene interactable at content that exists', () => {
    for (const interactable of TEST_SCENE_INTERACTABLES) {
      if (interactable.kind === 'dialogue') {
        expect(DIALOGUES.has(interactable.targetId)).toBe(true);
      } else {
        expect(EVIDENCE_BY_ID.has(interactable.targetId)).toBe(true);
      }
    }
  });

  it('refuses duplicate dialogue ids when the registry is built', () => {
    expect(() =>
      buildDialogueRegistry([...DIALOGUE_GRAPH_LIST, ...DIALOGUE_GRAPH_LIST], new Set()),
    ).toThrow(/Duplicate dialogue id/);
  });
});

describe('mechanics: prompts and conversations', () => {
  it('offers the nearest interaction within reach, naming the bound key', () => {
    const h = harness();
    h.step();
    expect(h.latest().prompt).toBe('E: Talk to the guide');
  });

  it('offers nothing when the player is out of reach', () => {
    const h = harness();
    h.step([], FAR_AWAY);
    expect(h.latest().prompt).toBeNull();
  });

  it('opens the guide conversation and blocks movement while it is open', () => {
    const h = harness();
    h.step(['interact']);
    const dialogue = h.latest().dialogue;
    expect(dialogue?.text).toContain('Placeholder conversation');
    expect(dialogue?.options.map((option) => option.id)).toEqual(['ask', 'leave']);
    expect(h.latest().blocksMovement).toBe(true);
    expect(h.latest().prompt).toBeNull();
  });

  it('closes the conversation when the player leaves', () => {
    const h = harness();
    h.step(['interact']);
    h.mechanics.chooseReply('leave');
    expect(h.latest().dialogue).toBeNull();
    expect(h.latest().blocksMovement).toBe(false);
  });

  it('records the flags of each reply and runs the conversation to its end', () => {
    const h = harness();
    h.step(['interact']);
    h.mechanics.chooseReply('ask');
    expect(h.snapshot().flags['dev.asked-about-test']).toBe(true);
    expect(h.latest().dialogue?.text).toContain('technical test scene');
    expect(h.latest().dialogue?.canAdvance).toBe(true);

    h.mechanics.continueDialogue();
    expect(h.latest().dialogue).toBeNull();
    expect(h.snapshot().flags['dev.conversation-finished']).toBe(true);
  });

  it('ignores the phone while a conversation is open', () => {
    const h = harness();
    h.step(['interact']);
    h.step(['openPhone']);
    expect(h.latest().phone).toBe('closed');
  });
});

describe('mechanics: phone and photography', () => {
  it('opens the camera, and closes it when the same tab is pressed again', () => {
    const h = harness();
    h.step(['openPhone']);
    expect(h.latest().phone).toBe('camera');
    expect(h.latest().blocksMovement).toBe(true);
    h.step(['openPhone']);
    expect(h.latest().phone).toBe('closed');
    expect(h.latest().blocksMovement).toBe(false);
  });

  it('records a photograph of evidence in frame and discovers that evidence', () => {
    const h = harness();
    h.step(['capturePhoto']);
    expect(h.photos()).toEqual([
      expect.objectContaining({ id: 'photo-1', evidenceId: 'dev-instrument-reading' }),
    ]);
    expect(h.snapshot().discoveredEvidenceIds).toEqual(['dev-instrument-reading']);
    expect(h.latest().message).toBe('Photographed the instrument.');
  });

  it('keeps one discovery per evidence record, but one photo per shutter press', () => {
    const h = harness();
    h.step(['capturePhoto']);
    h.step(['capturePhoto']);
    expect(h.photos()).toHaveLength(2);
    expect(h.snapshot().discoveredEvidenceIds).toEqual(['dev-instrument-reading']);
  });

  it('says so when nothing documentable is in frame, and records nothing', () => {
    const h = harness();
    h.step(['capturePhoto'], FACING_AWAY);
    expect(h.latest().message).toBe('Nothing in frame.');
    expect(h.photos()).toHaveLength(0);
  });

  it('refuses the shutter while the journal is showing', () => {
    const h = harness();
    h.step(['openJournal']);
    expect(h.latest().phone).toBe('journal');
    h.step(['capturePhoto']);
    expect(h.photos()).toHaveLength(0);
  });

  it('lists discovered evidence in the journal, keeping observation and interpretation apart', () => {
    const h = harness();
    h.step(['capturePhoto']);
    h.step(['openJournal']);
    const [entry] = h.latest().journal;
    expect(entry?.title).toBe('Instrument reading (placeholder)');
    expect(entry?.observation).not.toBe(entry?.interpretation);
    expect(entry?.interpretation).not.toBeNull();
  });
});

describe('mechanics: feedback and publishing', () => {
  it('clears a feedback message after its time, and not before', () => {
    const h = harness();
    h.step(['capturePhoto'], FACING_AWAY);
    expect(h.latest().message).not.toBeNull();

    h.advance(MESSAGE_MS - 1000);
    h.step();
    expect(h.latest().message).not.toBeNull();

    h.advance(2000);
    h.step();
    expect(h.latest().message).toBeNull();
  });

  it('publishes only when the view changes', () => {
    const h = harness();
    h.step();
    h.step();
    h.step();
    expect(h.views).toHaveLength(1);
  });
});
