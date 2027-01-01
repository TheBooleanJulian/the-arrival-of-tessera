import { z } from 'zod';

/**
 * Gameplay actions. Gameplay code asks "is moveForward held?", never "is KeyW held?".
 * Physical key codes (KeyboardEvent.code) are bound to actions in data/config.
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
] as const;

export const ActionIdSchema = z.enum(ACTION_IDS);
export type ActionId = z.infer<typeof ActionIdSchema>;

/** Every action must have at least one key code, so nothing becomes unreachable by accident. */
export const InputBindingsSchema = z.record(ActionIdSchema, z.array(z.string().min(1)).min(1));
export type InputBindings = z.infer<typeof InputBindingsSchema>;
