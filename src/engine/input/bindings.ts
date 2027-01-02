import {
  ACTION_IDS,
  InputBindingsSchema,
  PRESS_ACTIONS,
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

/** Pure: the one-shot actions a key code triggers when pressed down (not while held). */
export function pressActionsForCode(bindings: InputBindings, code: string): ActionId[] {
  const actions: ActionId[] = [];
  for (const action of PRESS_ACTIONS) {
    if (bindings[action].includes(code)) actions.push(action);
  }
  return actions;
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

/**
 * Pure: builds game bindings from the shell's current key codes. Any action the shell does not
 * know about (or left without keys) falls back to the default binding, so nothing is unbound.
 */
export function bindingsFromCodes(
  codesFor: (action: ActionId) => readonly string[],
  defaults: InputBindings,
): InputBindings {
  const result: Partial<Record<ActionId, string[]>> = {};
  for (const action of ACTION_IDS) {
    const codes = codesFor(action).filter((code) => code.length > 0);
    result[action] = codes.length > 0 ? [...codes] : [...defaults[action]];
  }
  return InputBindingsSchema.parse(result);
}
