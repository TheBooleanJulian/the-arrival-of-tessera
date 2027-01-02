import type { DialogueGraph } from '@/data/schemas/dialogue';
import { validateDialogueGraph } from './validateDialogueGraph';

/**
 * Checks every graph and returns them by id. Any error (missing node, unknown speaker) throws, so a
 * broken conversation stops the session from starting instead of failing mid-scene.
 */
export function buildDialogueRegistry(
  graphs: readonly DialogueGraph[],
  knownSpeakers: ReadonlySet<string>,
): ReadonlyMap<string, DialogueGraph> {
  const registry = new Map<string, DialogueGraph>();
  for (const graph of graphs) {
    if (registry.has(graph.id)) {
      throw new Error(`Duplicate dialogue id "${graph.id}"`);
    }
    const errors = validateDialogueGraph(graph, knownSpeakers).filter(
      (issue) => issue.severity === 'error',
    );
    if (errors.length > 0) {
      throw new Error(`Invalid dialogue "${graph.id}": ${errors[0]?.message ?? 'unknown issue'}`);
    }
    registry.set(graph.id, graph);
  }
  return registry;
}
