import {
  ACTION_IDS,
  InputBindingsSchema,
  type ActionId,
  type InputBindings,
} from '@/data/schemas/input';

/** Pure: which actions are held, given the physical key codes that are down. */
export function resolveHeldActions(
  bindings: InputBindings,
  codesDown: ReadonlySet<string>,
): Set<ActionId> {
  const held = new Set<ActionId>();
  for (const action of ACTION_IDS) {
    if (bindings[action].some((code) => codesDown.has(code))) {
      held.add(action);
    }
  }
  return held;
}

/**
 * Pure: returns new bindings with one action rebound. Validation keeps every action bound to at
 * least one key, so a bad remap cannot silently disable a control.
 */
export function rebindAction(
  bindings: InputBindings,
  action: ActionId,
  codes: readonly string[],
): InputBindings {
  return InputBindingsSchema.parse({ ...bindings, [action]: [...codes] });
}
