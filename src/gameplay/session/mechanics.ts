import type { ActionId } from '@/data/schemas/input';
import type { DialogueGraph } from '@/data/schemas/dialogue';
import type { Evidence } from '@/data/schemas/evidence';
import type { Mission } from '@/data/schemas/mission';
import {
  advanceDialogue,
  chooseOption,
  dialogueView,
  startDialogue,
  type DialogueContext,
  type DialogueState,
  type DialogueView,
} from '@/narrative/dialogue/dialogueRunner';
import { advanceNarrative } from '@/narrative/state/advanceNarrative';
import type { NarrativeSnapshot } from '@/narrative/state/narrativeStore';
import { nearestInteractable, type Interactable, type Vec3 } from '../interaction/interactables';
import { findPhotoTarget } from '../photography/framing';

/**
 * Gameplay mechanics for talking, photographing and the phone. Pure TypeScript: no React, no
 * Three.js. The game loop calls `update` once per fixed step, and the UI reads the published view.
 * Narrative state is read and written only through the injected `narrative` accessor.
 */

export type PhoneMode = 'closed' | 'camera' | 'journal';

/** A photograph taken in the session. Only its id is saved; `takenAt` is not kept across a reload. */
export interface Photo {
  readonly id: string;
  readonly evidenceId: string | null;
  readonly takenAt: string | null;
}

export interface JournalEntry {
  readonly id: string;
  readonly title: string;
  readonly kind: Evidence['kind'];
  readonly source: string;
  /** What was recorded. */
  readonly observation: string;
  /** The player's reading. Not proof. */
  readonly interpretation: string | null;
  readonly confidence: Evidence['confidence'] | null;
}

export interface MechanicsView {
  /** The key and action on offer, such as "E: Talk to the guide". Null when nothing is in reach. */
  readonly prompt: string | null;
  readonly dialogue: DialogueView | null;
  readonly phone: PhoneMode;
  readonly journal: readonly JournalEntry[];
  readonly photos: readonly Photo[];
  /** One line of feedback, such as "Photographed the instrument." */
  readonly message: string | null;
  /** True while a conversation or the phone is open. The player does not walk then. */
  readonly blocksMovement: boolean;
}

export interface MechanicsDeps {
  readonly dialogues: ReadonlyMap<string, DialogueGraph>;
  readonly evidence: ReadonlyMap<string, Evidence>;
  readonly missions: readonly Mission[];
  readonly narrative: {
    read(): NarrativeSnapshot;
    write(next: NarrativeSnapshot): void;
  };
  /** Photographs taken this session. The session keeps them and saves their ids. */
  readonly photos: {
    read(): readonly Photo[];
    write(next: readonly Photo[]): void;
  };
  /** The key currently bound to an action, for prompts. */
  keyName(action: ActionId): string;
  now(): Date;
  /** Called when a mission completes, so the session can save. */
  onAutosave(reason: 'mission-completed'): void;
  /** Called only when the published view actually changes. */
  onView(view: MechanicsView): void;
}

export interface PlayerFrame {
  readonly position: Vec3;
  /** Camera yaw, in radians, as used by OrbitCamera. */
  readonly yawRadians: number;
}

/** How long a one-line feedback message stays on screen. */
const MESSAGE_MS = 4000;

interface ActiveDialogue {
  readonly graph: DialogueGraph;
  readonly state: DialogueState;
}

export class MechanicsController {
  private readonly deps: MechanicsDeps;
  private dialogue: ActiveDialogue | null = null;
  private phone: PhoneMode = 'closed';
  private message: string | null = null;
  private messageUntil = 0;
  private interactables: readonly Interactable[] = [];
  private nearest: Interactable | null = null;
  private lastPublished = '';

  constructor(deps: MechanicsDeps) {
    this.deps = deps;
  }

  get blocksMovement(): boolean {
    return this.dialogue !== null || this.phone !== 'closed';
  }

  /** Called once per fixed step with the actions pressed this step. */
  update(
    pressed: ReadonlySet<ActionId>,
    frame: PlayerFrame,
    interactables: readonly Interactable[],
  ): void {
    if (this.message !== null && this.deps.now().getTime() >= this.messageUntil) {
      this.setMessage(null);
    }
    this.interactables = interactables;
    this.nearest = nearestInteractable(frame.position, interactables);

    if (pressed.has('openPhone')) this.togglePhone('camera');
    if (pressed.has('openJournal')) this.togglePhone('journal');
    if (pressed.has('interact')) this.interact();
    if (pressed.has('capturePhoto')) this.capture(frame);

    this.publish();
  }

  /** The phone's tabs: open a mode, or close the phone when it is already showing that mode. */
  togglePhone(mode: 'camera' | 'journal'): void {
    if (this.dialogue) return;
    this.phone = this.phone === mode ? 'closed' : mode;
    this.setMessage(null);
    this.publish();
  }

  closePhone(): void {
    this.phone = 'closed';
    this.publish();
  }

  /** The player picked a reply. Unavailable replies are refused by the runner. */
  chooseReply(optionId: string): void {
    const active = this.dialogue;
    if (!active) return;
    const snapshot = this.deps.narrative.read();
    const step = chooseOption(active.graph, active.state, optionId, this.context(snapshot));
    this.applyStep(active.graph, step.state, step.flags, snapshot);
    this.publish();
  }

  /** The player continued past a line that has no replies. */
  continueDialogue(): void {
    const active = this.dialogue;
    if (!active) return;
    const snapshot = this.deps.narrative.read();
    const step = advanceDialogue(active.graph, active.state, snapshot.flags);
    this.applyStep(active.graph, step.state, step.flags, snapshot);
    this.publish();
  }

  private interact(): void {
    if (this.dialogue) {
      // Replies are chosen on screen. Only a line with no replies moves on from the keyboard.
      this.continueDialogue();
      return;
    }
    if (this.phone !== 'closed') return;
    const target = this.nearest;
    if (!target) return;

    if (target.kind === 'evidence') {
      this.setMessage(`Press ${this.deps.keyName('capturePhoto')} to photograph ${target.label}.`);
      return;
    }

    const graph = this.deps.dialogues.get(target.targetId);
    if (!graph) {
      this.setMessage(`There is nothing to say to ${target.label} yet.`);
      return;
    }
    const snapshot = this.deps.narrative.read();
    const step = startDialogue(graph, snapshot.flags);
    this.setMessage(null);
    this.applyStep(graph, step.state, step.flags, snapshot);
  }

  private capture(frame: PlayerFrame): void {
    if (this.dialogue || this.phone === 'journal') return;
    const target = findPhotoTarget(frame.position, frame.yawRadians, this.interactables);
    if (!target) {
      this.setMessage('Nothing in frame.');
      return;
    }
    const snapshot = this.deps.narrative.read();
    const photos = this.deps.photos.read();
    const evidence = this.deps.evidence.get(target.targetId) ?? null;
    const photo: Photo = {
      id: `photo-${photos.length + 1}`,
      evidenceId: evidence?.id ?? null,
      takenAt: this.deps.now().toISOString(),
    };
    const discovered =
      evidence && !snapshot.discoveredEvidenceIds.includes(evidence.id)
        ? [...snapshot.discoveredEvidenceIds, evidence.id]
        : snapshot.discoveredEvidenceIds;
    this.deps.narrative.write({ ...snapshot, discoveredEvidenceIds: discovered });
    this.deps.photos.write([...photos, photo]);
    this.setMessage(`Photographed ${target.label}.`);
  }

  /** Writes flags back, refreshes missions, and closes the conversation if it has ended. */
  private applyStep(
    graph: DialogueGraph,
    state: DialogueState,
    flags: NarrativeSnapshot['flags'],
    before: NarrativeSnapshot,
  ): void {
    const advanced = advanceNarrative(this.deps.missions, { flags, missions: before.missions });
    this.deps.narrative.write({
      ...before,
      flags: advanced.flags,
      missions: advanced.missions,
    });
    if (advanced.completed.length > 0) {
      this.deps.onAutosave('mission-completed');
    }

    if (state.nodeId === null) {
      this.dialogue = null;
    } else {
      this.dialogue = { graph, state };
    }
  }

  private setMessage(text: string | null): void {
    this.message = text;
    this.messageUntil = text === null ? 0 : this.deps.now().getTime() + MESSAGE_MS;
  }

  private context(snapshot: NarrativeSnapshot): DialogueContext {
    return {
      flags: snapshot.flags,
      discoveredEvidenceIds: new Set(snapshot.discoveredEvidenceIds),
    };
  }

  private view(): MechanicsView {
    const snapshot = this.deps.narrative.read();
    const context = this.context(snapshot);

    let dialogue: DialogueView | null = null;
    if (this.dialogue) {
      dialogue = dialogueView(this.dialogue.graph, this.dialogue.state, context);
      if (dialogue?.stuck) {
        // A conversation with no reachable reply cannot continue. End it rather than trap the player.
        this.dialogue = null;
        dialogue = null;
        this.setMessage('The conversation has nowhere to go from here.');
      }
    }

    const journal: JournalEntry[] = [];
    for (const id of snapshot.discoveredEvidenceIds) {
      const entry = this.deps.evidence.get(id);
      if (!entry) continue;
      journal.push({
        id: entry.id,
        title: entry.title,
        kind: entry.kind,
        source: entry.source,
        observation: entry.observation,
        interpretation: entry.interpretation ?? null,
        confidence: entry.confidence ?? null,
      });
    }

    return {
      prompt: this.promptText(),
      dialogue,
      phone: this.phone,
      journal,
      photos: this.deps.photos.read(),
      message: this.message,
      blocksMovement: this.blocksMovement,
    };
  }

  private promptText(): string | null {
    if (this.dialogue || this.phone !== 'closed' || !this.nearest) return null;
    if (this.nearest.kind === 'dialogue') {
      return `${this.deps.keyName('interact')}: Talk to ${this.nearest.label}`;
    }
    return `${this.deps.keyName('capturePhoto')}: Photograph ${this.nearest.label}`;
  }

  private publish(): void {
    const view = this.view();
    const serialised = JSON.stringify(view);
    if (serialised === this.lastPublished) return;
    this.lastPublished = serialised;
    this.deps.onView(view);
  }
}
