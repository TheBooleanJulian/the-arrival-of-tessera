/** Fixed simulation step: 60 updates per second, independent of the display's frame rate. */
export const FIXED_STEP_SECONDS = 1 / 60;

/** Longer frames (tab switches, breakpoints) are clamped so the simulation never tries to catch up all at once. */
const MAX_FRAME_SECONDS = 0.25;
const MAX_STEPS_PER_FRAME = 5;

export interface FixedStepResult {
  steps: number;
  /** Time left over after the steps, in seconds. Used to interpolate rendering between steps. */
  accumulator: number;
}

/**
 * Pure: converts elapsed frame time into whole fixed steps. Excess beyond the step cap is dropped,
 * which prevents a "spiral of death" after a long stall.
 */
export function consumeFixedSteps(
  accumulator: number,
  frameSeconds: number,
  step: number = FIXED_STEP_SECONDS,
  maxSteps: number = MAX_STEPS_PER_FRAME,
): FixedStepResult {
  let remaining = accumulator + Math.min(Math.max(frameSeconds, 0), MAX_FRAME_SECONDS);
  let steps = 0;
  while (remaining >= step && steps < maxSteps) {
    remaining -= step;
    steps += 1;
  }
  if (remaining >= step) {
    remaining %= step;
  }
  return { steps, accumulator: remaining };
}

export interface LoopHandlers {
  fixedUpdate(dt: number): void;
  render(alpha: number): void;
}

/** requestAnimationFrame loop with a fixed-step simulation and an interpolated render. */
export class GameLoop {
  private readonly handlers: LoopHandlers;
  private readonly requestFrame: (callback: FrameRequestCallback) => number;
  private readonly cancelFrame: (id: number) => void;
  private accumulator = 0;
  private lastTime: number | null = null;
  private frameId: number | null = null;
  private running = false;

  constructor(
    handlers: LoopHandlers,
    requestFrame: (callback: FrameRequestCallback) => number = (callback) =>
      window.requestAnimationFrame(callback),
    cancelFrame: (id: number) => void = (id) => window.cancelAnimationFrame(id),
  ) {
    this.handlers = handlers;
    this.requestFrame = requestFrame;
    this.cancelFrame = cancelFrame;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = null;
    this.frameId = this.requestFrame(this.onFrame);
  }

  stop(): void {
    this.running = false;
    if (this.frameId !== null) {
      this.cancelFrame(this.frameId);
      this.frameId = null;
    }
  }

  private readonly onFrame = (time: number): void => {
    if (!this.running) return;
    const frameSeconds = this.lastTime === null ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;

    const result = consumeFixedSteps(this.accumulator, frameSeconds);
    this.accumulator = result.accumulator;
    for (let i = 0; i < result.steps; i++) {
      this.handlers.fixedUpdate(FIXED_STEP_SECONDS);
    }
    this.handlers.render(this.accumulator / FIXED_STEP_SECONDS);

    this.frameId = this.requestFrame(this.onFrame);
  };
}
