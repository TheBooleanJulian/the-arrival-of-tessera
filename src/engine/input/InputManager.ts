import type { ActionId, InputBindings } from '@/data/schemas/input';
import { resolveHeldActions } from './bindings';

export interface InputState {
  readonly held: ReadonlySet<ActionId>;
  /** Pointer drag since the last consume, in CSS pixels. */
  readonly look: { readonly x: number; readonly y: number };
  /** Wheel delta since the last consume. Positive zooms out. */
  readonly zoom: number;
}

function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement
  );
}

/**
 * Keyboard, pointer drag and wheel, exposed as gameplay actions. Gameplay reads `consume()` once per
 * fixed step. Listeners attach only while enabled, so nothing reacts during the splash.
 */
export class InputManager {
  private bindings: InputBindings;
  private readonly canvas: HTMLElement;
  private readonly codesDown = new Set<string>();
  private dragging = false;
  private lookX = 0;
  private lookY = 0;
  private zoomDelta = 0;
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

  consume(): InputState {
    const state: InputState = {
      held: resolveHeldActions(this.bindings, this.codesDown),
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

  private readonly reset = (): void => {
    this.codesDown.clear();
    this.dragging = false;
    this.lookX = 0;
    this.lookY = 0;
    this.zoomDelta = 0;
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isTextEntry(event.target)) return;
    if (this.isBound(event.code)) event.preventDefault();
    this.codesDown.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.codesDown.delete(event.code);
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.dragging = true;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    this.lookX += event.movementX;
    this.lookY += event.movementY;
  };

  private readonly onPointerUp = (): void => {
    this.dragging = false;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.zoomDelta += event.deltaY;
  };
}
