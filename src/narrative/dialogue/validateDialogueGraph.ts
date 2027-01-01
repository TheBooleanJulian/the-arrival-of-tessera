import type { DialogueGraph } from '@/data/schemas/dialogue';

export interface DialogueIssue {
  severity: 'error' | 'warning';
  message: string;
}

/**
 * Checks references and reachability. Errors break the conversation (missing start node, dangling
 * ids, unknown speaker). Warnings flag content nobody can reach. Cycles are allowed because
 * dialogue loops are a legitimate design tool.
 */
export function validateDialogueGraph(
  graph: DialogueGraph,
  knownCharacterIds: ReadonlySet<string>,
): DialogueIssue[] {
  const issues: DialogueIssue[] = [];
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));

  if (!nodes.has(graph.startNodeId)) {
    issues.push({ severity: 'error', message: `start node "${graph.startNodeId}" does not exist` });
  }

  const checkTarget = (from: string, target: string | null): void => {
    if (target !== null && !nodes.has(target)) {
      issues.push({ severity: 'error', message: `"${from}" points to missing node "${target}"` });
    }
  };

  for (const node of graph.nodes) {
    if (node.speaker !== null && !knownCharacterIds.has(node.speaker)) {
      issues.push({
        severity: 'error',
        message: `node "${node.id}" has unknown speaker "${node.speaker}"`,
      });
    }
    checkTarget(node.id, node.next);
    for (const option of node.options) {
      checkTarget(`${node.id}/${option.id}`, option.next);
    }
  }

  if (nodes.has(graph.startNodeId)) {
    const reachable = new Set<string>();
    const pending = [graph.startNodeId];
    while (pending.length > 0) {
      const id = pending.pop();
      if (id === undefined || reachable.has(id)) continue;
      reachable.add(id);
      const node = nodes.get(id);
      if (!node) continue;
      const targets = [node.next, ...node.options.map((option) => option.next)];
      for (const target of targets) {
        if (target !== null && nodes.has(target)) pending.push(target);
      }
    }
    for (const node of graph.nodes) {
      if (!reachable.has(node.id)) {
        issues.push({ severity: 'warning', message: `node "${node.id}" is unreachable` });
      }
    }
  }

  return issues;
}
