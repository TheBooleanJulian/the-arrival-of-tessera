import type { DialogueGraph } from '@/data/schemas/dialogue';
import type { FlagState } from '@/narrative/conditions/evaluateCondition';
import type { FlagMap } from '@/narrative/flags/applyEffects';
import {
  advanceDialogueNode,
  chooseDialogueOption,
  getDialogueNodeView,
  startDialogue as enterStartNode,
} from './dialogueRuntime';

/**
 * Session-facing view of a conversation. It wraps the dialogue runtime (dialogueRuntime.ts) and
 * adds the state the UI needs: the current node, whether the player can continue, and whether the
 * conversation has no reachable reply. The runtime owns the rules; this file owns only the shape.
 */

/** `nodeId: null` means the conversation has ended. */
export interface DialogueState {
  readonly graphId: string;
  readonly nodeId: string | null;
}

export interface DialogueContext {
  readonly flags: FlagState;
  readonly discoveredEvidenceIds: ReadonlySet<string>;
}

export interface DialogueStep {
  readonly state: DialogueState;
  readonly flags: FlagMap;
}

export interface DialogueView {
  readonly graphId: string;
  readonly nodeId: string;
  readonly speaker: string | null;
  readonly text: string;
  /** Options the player may pick now. Hidden options are not listed. */
  readonly options: readonly { readonly id: string; readonly text: string }[];
  /** True when the node has no options and the player can continue. */
  readonly canAdvance: boolean;
  /** True when the node has options but none are available. The conversation cannot continue. */
  readonly stuck: boolean;
}

export function startDialogue(graph: DialogueGraph, flags: FlagMap): DialogueStep {
  const step = enterStartNode(graph, flags);
  return { state: { graphId: graph.id, nodeId: step.nodeId }, flags: step.flags };
}

/** What the player sees at the current node, or null when the conversation has ended. */
export function dialogueView(
  graph: DialogueGraph,
  state: DialogueState,
  context: DialogueContext,
): DialogueView | null {
  if (state.nodeId === null) return null;
  const { node, options } = getDialogueNodeView(graph, state.nodeId, context.flags, [
    ...context.discoveredEvidenceIds,
  ]);
  return {
    graphId: graph.id,
    nodeId: node.id,
    speaker: node.speaker,
    text: node.text,
    options: options.map((option) => ({ id: option.id, text: option.text })),
    canAdvance: node.options.length === 0,
    stuck: node.options.length > 0 && options.length === 0,
  };
}

/** Continues past a node with no options. Returns the same state if the node has options. */
export function advanceDialogue(
  graph: DialogueGraph,
  state: DialogueState,
  flags: FlagMap,
): DialogueStep {
  if (state.nodeId === null) return { state, flags };
  const step = advanceDialogueNode(graph, state.nodeId, flags);
  return { state: { graphId: graph.id, nodeId: step.nodeId }, flags: step.flags };
}

/** The player picks one of the available options. Unavailable options are refused by the runtime. */
export function chooseOption(
  graph: DialogueGraph,
  state: DialogueState,
  optionId: string,
  context: DialogueContext,
): DialogueStep {
  if (state.nodeId === null) throw new Error('The conversation has already ended');
  const transition = chooseDialogueOption(graph, state.nodeId, optionId, context.flags, [
    ...context.discoveredEvidenceIds,
  ]);
  return {
    state: { graphId: graph.id, nodeId: transition.nextNodeId },
    flags: transition.flags,
  };
}
