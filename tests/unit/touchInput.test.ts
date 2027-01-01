import { describe, expect, it } from 'vitest';
import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { InputManager } from '@/engine/input/InputManager';
import { STICK_DEAD_ZONE, stickToHeldActions, stickVector } from '@/engine/input/touchStick';

describe('stickVector', () => {
  it('is zero at the centre and has no radius', () => {
    expect(stickVector(0, 0, 56)).toEqual({ x: 0, y: 0 });
    expect(stickVector(10, 10, 0)).toEqual({ x: 0, y: 0 });
  });

  it('flips screen y so that dragging up is positive', () => {
    const up = stickVector(0, -28, 56);
    expect(up.x).toBeCloseTo(0);
    expect(up.y).toBeCloseTo(0.5);
    expect(stickVector(28, 0, 56).x).toBeCloseTo(0.5);
  });

  it('clamps a far offset to the unit circle, on axes and diagonals', () => {
    expect(stickVector(300, 0, 56)).toEqual({ x: 1, y: 0 });
    const diagonal = stickVector(300, 300, 56);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1);
    expect(diagonal.y).toBeLessThan(0);
  });
});

describe('stickToHeldActions', () => {
  it('maps up, down, left and right to the movement actions', () => {
    expect([...stickToHeldActions(0, 1)]).toEqual(['moveForward']);
    expect([...stickToHeldActions(0, -1)]).toEqual(['moveBackward']);
    expect([...stickToHeldActions(-1, 0)]).toEqual(['moveLeft']);
    expect([...stickToHeldActions(1, 0)]).toEqual(['moveRight']);
  });

  it('holds two actions on a diagonal', () => {
    const held = stickToHeldActions(0.7, 0.7);
    expect(held.has('moveForward')).toBe(true);
    expect(held.has('moveRight')).toBe(true);
    expect(held.size).toBe(2);
  });

  it('ignores deflection inside the dead zone, including its edge', () => {
    expect(stickToHeldActions(0, STICK_DEAD_ZONE).size).toBe(0);
    expect(stickToHeldActions(0.05, -0.1).size).toBe(0);
  });
});

describe('InputManager touch state', () => {
  // consume() reads only bindings and touch state, so the canvas is not needed here.
  const manager = () => new InputManager(DEFAULT_INPUT_BINDINGS, {} as HTMLElement);

  it('turns the virtual stick into held movement actions', () => {
    const input = manager();
    input.setTouchStick(0, 1);
    expect(input.consume().held.has('moveForward')).toBe(true);
  });

  it('keeps the stick held across steps until it is released', () => {
    const input = manager();
    input.setTouchStick(-1, 0);
    expect(input.consume().held.has('moveLeft')).toBe(true);
    expect(input.consume().held.has('moveLeft')).toBe(true);
    input.setTouchStick(0, 0);
    expect(input.consume().held.size).toBe(0);
  });

  it('maps the run hold to sprint', () => {
    const input = manager();
    input.setTouchRun(true);
    expect(input.consume().held.has('sprint')).toBe(true);
    input.setTouchRun(false);
    expect(input.consume().held.has('sprint')).toBe(false);
  });
});
