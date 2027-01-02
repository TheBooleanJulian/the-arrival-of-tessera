import { z } from 'zod';

/**
 * Gameplay actions. Gameplay code asks "is moveForward held?", never "is KeyW held?".
 * Physical key codes (KeyboardEvent.code) are bound to actions in data/config.
 *
 * Pause is not listed here: the shared TBJ shell owns Escape and the pause menu, and touch devices
 * use a pause button that calls the shell directly.
 */
export const ACTION_IDS = [
  'moveForward',
  'moveBackward',
  'moveLeft',
  'moveRight',
  'sprint',
  'lookLeft',
  'lookRight',
  'lookUp',
  'lookDown',
  'interact',
  'capturePhoto',
  'openPhone',
  'openJournal',
] as const;

export const ActionIdSchema = z.enum(ACTION_IDS);
export type ActionId = z.infer<typeof ActionIdSchema>;

/** Every action must have at least one key code, so nothing becomes unreachable by accident. */
export const InputBindingsSchema = z.record(ActionIdSchema, z.array(z.string().min(1)).min(1));
export type InputBindings = z.infer<typeof InputBindingsSchema>;

/** Actions that fire once per key press (or touch tap), not while held. */
export const PRESS_ACTIONS: ReadonlySet<ActionId> = new Set<ActionId>([
  'interact',
  'capturePhoto',
  'openPhone',
  'openJournal',
]);
