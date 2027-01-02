import { InputBindingsSchema, type InputBindings } from '../schemas/input';
import { parseContent } from '../schemas/common';

/**
 * Default physical key codes (KeyboardEvent.code). The shell's settings can rebind them, and the
 * game reads the shell's bindings when they change.
 */
export const DEFAULT_INPUT_BINDINGS: InputBindings = parseContent(
  InputBindingsSchema,
  {
    moveForward: ['KeyW'],
    moveBackward: ['KeyS'],
    moveLeft: ['KeyA'],
    moveRight: ['KeyD'],
    sprint: ['ShiftLeft', 'ShiftRight'],
    lookLeft: ['ArrowLeft'],
    lookRight: ['ArrowRight'],
    lookUp: ['ArrowUp'],
    lookDown: ['ArrowDown'],
    interact: ['KeyE'],
    capturePhoto: ['KeyF'],
    openPhone: ['KeyQ'],
    openJournal: ['KeyJ'],
  },
  'default input bindings',
);
