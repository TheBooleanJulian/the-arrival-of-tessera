import type { DialogueGraph, DialogueNode, DialogueOption } from '@/data/schemas/dialogue';
import { evaluateCondition, type FlagState } from '@/narrative/conditions/evaluateCondition';
import { applyEffects, type FlagMap } from '@/narrative/flags/applyEffects';

/** Runtime view of a dialogue node after flag and evidence gating. */
export interface DialogueNodeView {
  node: DialogueNode;
  options: DialogueOption[];
}

/** Result of selecting a dialogue option. Effects are applied before the next node is evaluated. */
export interface DialogueTransition {
  flags: FlagMap;
  nextNodeId: string | null;
  ended: boolean;
}

export function getDialogueNodeView(
  graph: DialogueGraph,
  nodeId: string,
  flags: FlagState,
  discoveredEvidenceIds: readonly string[],
): DialogueNodeView {
  const node = graph.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) throw new Error(`Dialogue "${graph.id}" references missing node "${nodeId}"`);

  const evidence = new Set(discoveredEvidenceIds);
  const options = node.options.filter(
    (option) =>
      option.conditions.every((condition) => evaluateCondition(condition, flags)) &&
      option.requiresEvidence.every((id) => evidence.has(id)),
  );

  return { node, options };
}

/** Returns the start node after applying its entry effects. */
export function startDialogue(
  graph: DialogueGraph,
  flags: FlagState,
): {
  nodeId: string;
  flags: FlagMap;
} {
  const start = graph.nodes.find((node) => node.id === graph.startNodeId);
  if (!start) {
    throw new Error(`Dialogue "${graph.id}" references missing start node "${graph.startNodeId}"`);
  }
  return { nodeId: start.id, flags: applyEffects(flags, start.effects) };
}

/**
 * Continues past a node that has no options. Its `next` node is entered and that node's effects
 * apply. A null `next` ends the conversation. A node with options is returned unchanged.
 */
export function advanceDialogueNode(
  graph: DialogueGraph,
  nodeId: string,
  flags: FlagState,
): { nodeId: string | null; flags: FlagMap } {
  const node = graph.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) throw new Error(`Dialogue "${graph.id}" references missing node "${nodeId}"`);
  if (node.options.length > 0) return { nodeId, flags: applyEffects(flags, []) };
  if (node.next === null) return { nodeId: null, flags: applyEffects(flags, []) };

  const nextNode = graph.nodes.find((candidate) => candidate.id === node.next);
  if (!nextNode) throw new Error(`Dialogue "${graph.id}" references missing node "${node.next}"`);
  return { nodeId: nextNode.id, flags: applyEffects(flags, nextNode.effects) };
}

/** Selects only an option currently visible to the player; hidden options cannot be forced. */
export function chooseDialogueOption(
  graph: DialogueGraph,
  nodeId: string,
  optionId: string,
  flags: FlagState,
  discoveredEvidenceIds: readonly string[],
): DialogueTransition {
  const view = getDialogueNodeView(graph, nodeId, flags, discoveredEvidenceIds);
  const option = view.options.find((candidate) => candidate.id === optionId);
  if (!option) {
    throw new Error(`Dialogue option "${optionId}" is unavailable at node "${nodeId}"`);
  }

  let nextFlags = applyEffects(flags, option.effects);
  if (option.next === null) {
    return { flags: nextFlags, nextNodeId: null, ended: true };
  }

  const nextNode = graph.nodes.find((node) => node.id === option.next);
  if (!nextNode) {
    throw new Error(`Dialogue "${graph.id}" references missing node "${option.next}"`);
  }
  nextFlags = applyEffects(nextFlags, nextNode.effects);
  return { flags: nextFlags, nextNodeId: nextNode.id, ended: false };
}
