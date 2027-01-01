import { InputBindingsSchema, type InputBindings } from '../schemas/input';
import { parseContent } from '../schemas/common';

/** Default physical key codes (KeyboardEvent.code). Players can rebind these later. */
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
  },
  'default input bindings',
);
