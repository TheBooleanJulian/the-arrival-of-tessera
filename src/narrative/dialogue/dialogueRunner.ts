import type { DialogueGraph, DialogueNode, DialogueOption } from '@/data/schemas/dialogue';
import { evaluateCondition, type FlagState } from '@/narrative/conditions/evaluateCondition';
import { applyEffects, type FlagMap } from '@/narrative/flags/applyEffects';

/**
 * Pure dialogue state machine. It knows nothing about rendering. The caller holds the state, passes
 * in the flags and discovered evidence, and stores the flags it gets back. Conversations move only
 * when the player acts, so a loop in the content cannot run away by itself.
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

function findNode(graph: DialogueGraph, nodeId: string): DialogueNode {
  const node = graph.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) throw new Error(`Dialogue "${graph.id}" has no node "${nodeId}"`);
  return node;
}

/** Pure: enters a node and applies its effects. A null node id ends the conversation. */
function enterNode(graph: DialogueGraph, nodeId: string | null, flags: FlagMap): DialogueStep {
  if (nodeId === null) {
    return { state: { graphId: graph.id, nodeId: null }, flags };
  }
  const node = findNode(graph, nodeId);
  return {
    state: { graphId: graph.id, nodeId },
    flags: applyEffects(flags, node.effects),
  };
}

/** True when an option's conditions and evidence requirements are met now. */
export function isOptionAvailable(option: DialogueOption, context: DialogueContext): boolean {
  return (
    option.conditions.every((condition) => evaluateCondition(condition, context.flags)) &&
    option.requiresEvidence.every((id) => context.discoveredEvidenceIds.has(id))
  );
}

export function startDialogue(graph: DialogueGraph, flags: FlagMap): DialogueStep {
  return enterNode(graph, graph.startNodeId, flags);
}

/** Pure: what the player sees at the current node, or null when the conversation has ended. */
export function dialogueView(
  graph: DialogueGraph,
  state: DialogueState,
  context: DialogueContext,
): DialogueView | null {
  if (state.nodeId === null) return null;
  const node = findNode(graph, state.nodeId);
  const options = node.options
    .filter((option) => isOptionAvailable(option, context))
    .map((option) => ({ id: option.id, text: option.text }));
  return {
    graphId: graph.id,
    nodeId: node.id,
    speaker: node.speaker,
    text: node.text,
    options,
    canAdvance: node.options.length === 0,
    stuck: node.options.length > 0 && options.length === 0,
  };
}

/** Pure: continues past a node that has no options. Returns the same state if it has options. */
export function advanceDialogue(
  graph: DialogueGraph,
  state: DialogueState,
  flags: FlagMap,
): DialogueStep {
  if (state.nodeId === null) return { state, flags };
  const node = findNode(graph, state.nodeId);
  if (node.options.length > 0) return { state, flags };
  return enterNode(graph, node.next, flags);
}

/** Pure: the player picks one of the available options. Unavailable options are refused. */
export function chooseOption(
  graph: DialogueGraph,
  state: DialogueState,
  optionId: string,
  context: DialogueContext,
): DialogueStep {
  if (state.nodeId === null) throw new Error('The conversation has already ended');
  const node = findNode(graph, state.nodeId);
  const option = node.options.find((candidate) => candidate.id === optionId);
  if (!option) throw new Error(`Node "${node.id}" has no option "${optionId}"`);
  if (!isOptionAvailable(option, context)) {
    throw new Error(`Option "${optionId}" is not available`);
  }
  const flags = applyEffects(context.flags, option.effects);
  return enterNode(graph, option.next, flags);
}
