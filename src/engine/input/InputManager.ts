import { PRESS_ACTIONS, type ActionId, type InputBindings } from '@/data/schemas/input';
import { pressActionsForCode, resolveHeldActions } from './bindings';
import { stickToHeldActions } from './touchStick';

export interface InputState {
  readonly held: ReadonlySet<ActionId>;
  /** One-shot actions triggered since the last consume (key press or touch tap). */
  readonly pressed: ReadonlySet<ActionId>;
  /** Pointer drag since the last consume, in CSS pixels. */
  readonly look: { readonly x: number; readonly y: number };
  /** Wheel or pinch delta since the last consume. Positive zooms out. */
  readonly zoom: number;
}

interface PointerPosition {
  readonly x: number;
  readonly y: number;
}

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement
  );
}

/** Enter and Space press a focused button, so there they belong to the button, not to gameplay. */
function isButtonPress(event: KeyboardEvent): boolean {
  if (event.code !== 'Enter' && event.code !== 'NumpadEnter' && event.code !== 'Space')
    return false;
  return event.target instanceof Element && event.target.closest('button') !== null;
}

/**
 * Keyboard, mouse, touch and wheel, exposed as gameplay actions. Gameplay reads `consume()` once per
 * fixed step. Listeners attach only while enabled, so nothing reacts during the splash.
 *
 * Touch has two inputs from the React overlay: a virtual stick (`setTouchStick`) and a run hold
 * (`setTouchRun`). On the canvas, one finger drags to look and two fingers pinch to zoom. Mouse
 * drag uses the same pointer path, so it behaves the same as before.
 */
export class InputManager {
  private bindings: InputBindings;
  private readonly canvas: HTMLElement;
  private readonly codesDown = new Set<string>();
  private readonly pointers = new Map<number, PointerPosition>();
  private pinchDistance: number | null = null;
  private lookX = 0;
  private lookY = 0;
  private zoomDelta = 0;
  private touchStick = { x: 0, y: 0 };
  private touchRun = false;
  private readonly pressedActions = new Set<ActionId>();
  private enabled = false;

  constructor(bindings: InputBindings, canvas: HTMLElement) {
    this.bindings = bindings;
    this.canvas = canvas;
  }

  enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.reset);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.reset);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.reset();
  }

  setBindings(bindings: InputBindings): void {
    this.bindings = bindings;
  }

  /** Virtual stick from the touch overlay. x and y are in the unit circle, y up is positive. */
  setTouchStick(x: number, y: number): void {
    this.touchStick = { x, y };
  }

  /** Run hold from the touch overlay. */
  setTouchRun(running: boolean): void {
    this.touchRun = running;
  }

  /** A one-shot action from a touch or on-screen button. Held-only actions are ignored. */
  pressTouch(action: ActionId): void {
    if (!this.enabled) return;
    if (PRESS_ACTIONS.has(action)) this.pressedActions.add(action);
  }

  consume(): InputState {
    const held = resolveHeldActions(this.bindings, this.codesDown);
    for (const action of stickToHeldActions(this.touchStick.x, this.touchStick.y)) {
      held.add(action);
    }
    if (this.touchRun) held.add('sprint');

    const pressed = new Set(this.pressedActions);
    this.pressedActions.clear();
    const state: InputState = {
      held,
      pressed,
      look: { x: this.lookX, y: this.lookY },
      zoom: this.zoomDelta,
    };
    this.lookX = 0;
    this.lookY = 0;
    this.zoomDelta = 0;
    return state;
  }

  private isBound(code: string): boolean {
    return Object.values(this.bindings).some((codes) => codes.includes(code));
  }

  private currentPinchDistance(): number {
    const [first, second] = this.pointers.values();
    if (!first || !second) return 0;
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  private readonly reset = (): void => {
    this.codesDown.clear();
    this.pointers.clear();
    this.pinchDistance = null;
    this.lookX = 0;
    this.lookY = 0;
    this.zoomDelta = 0;
    this.touchStick = { x: 0, y: 0 };
    this.touchRun = false;
    this.pressedActions.clear();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isTextEntry(event.target)) return;
    // A key already held for gameplay stays gameplay when focus moves to a button under it. Without
    // this, holding the interact key would press the first reply as soon as it appeared.
    if (isButtonPress(event) && !this.codesDown.has(event.code)) return;
    if (this.isBound(event.code)) event.preventDefault();
    this.codesDown.add(event.code);
    if (!event.repeat) {
      for (const action of pressActionsForCode(this.bindings, event.code)) {
        this.pressedActions.add(action);
      }
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.codesDown.delete(event.code);
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.canvas.setPointerCapture(event.pointerId);
    this.pinchDistance = this.pointers.size === 2 ? this.currentPinchDistance() : null;
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointers.size === 1) {
      this.lookX += event.clientX - previous.x;
      this.lookY += event.clientY - previous.y;
    } else if (this.pointers.size === 2 && this.pinchDistance !== null) {
      // Fingers moving apart (distance grows) zoom in, so the delta is negative.
      const distance = this.currentPinchDistance();
      this.zoomDelta += this.pinchDistance - distance;
      this.pinchDistance = distance;
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    this.pinchDistance = this.pointers.size === 2 ? this.currentPinchDistance() : null;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.zoomDelta += event.deltaY;
  };
}
