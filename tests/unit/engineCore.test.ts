import { describe, expect, it, vi } from 'vitest';
import { clamp, lerp, wrapAngle } from '@/shared/math';
import { createEventBus } from '@/shared/events/eventBus';
import { consumeFixedSteps, FIXED_STEP_SECONDS } from '@/engine/loop/GameLoop';
import { AssetCache } from '@/engine/assets/AssetCache';

describe('math helpers', () => {
  it('clamps to the inclusive range', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it('interpolates linearly', () => {
    expect(lerp(2, 6, 0.5)).toBe(4);
  });

  it('wraps angles into [-PI, PI)', () => {
    expect(wrapAngle(0)).toBeCloseTo(0);
    expect(wrapAngle(Math.PI * 3)).toBeCloseTo(-Math.PI);
    expect(wrapAngle(-Math.PI * 3)).toBeCloseTo(-Math.PI);
    expect(wrapAngle(Math.PI / 2)).toBeCloseTo(Math.PI / 2);
  });
});

describe('event bus', () => {
  type Events = { 'scene.loaded': { sceneId: string } };

  it('delivers payloads to subscribers and stops after unsubscribe', () => {
    const bus = createEventBus<Events>();
    const listener = vi.fn();
    const unsubscribe = bus.on('scene.loaded', listener);

    bus.emit('scene.loaded', { sceneId: 'a' });
    unsubscribe();
    bus.emit('scene.loaded', { sceneId: 'b' });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ sceneId: 'a' });
  });

  it('keeps other listeners running when one throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const bus = createEventBus<Events>();
    const after = vi.fn();
    bus.on('scene.loaded', () => {
      throw new Error('boom');
    });
    bus.on('scene.loaded', after);

    bus.emit('scene.loaded', { sceneId: 'a' });

    expect(after).toHaveBeenCalledOnce();
  });
});

describe('consumeFixedSteps', () => {
  it('turns one 60 Hz frame into one step and no remainder', () => {
    const result = consumeFixedSteps(0, FIXED_STEP_SECONDS);
    expect(result.steps).toBe(1);
    expect(result.accumulator).toBeCloseTo(0, 10);
  });

  it('carries leftover time into the next frame', () => {
    const first = consumeFixedSteps(0, FIXED_STEP_SECONDS / 2);
    expect(first.steps).toBe(0);
    const second = consumeFixedSteps(first.accumulator, FIXED_STEP_SECONDS / 2);
    expect(second.steps).toBe(1);
  });

  it('caps the steps per frame and drops the excess after a long stall', () => {
    const result = consumeFixedSteps(0, 10);
    expect(result.steps).toBe(5);
    expect(result.accumulator).toBeLessThan(FIXED_STEP_SECONDS);
  });

  it('ignores negative frame times', () => {
    expect(consumeFixedSteps(0.01, -5)).toEqual({ steps: 0, accumulator: 0.01 });
  });
});

describe('AssetCache', () => {
  it('loads each key once and shares the promise', async () => {
    const cache = new AssetCache();
    const loader = vi.fn(() => Promise.resolve('texture'));

    const [a, b] = await Promise.all([cache.load('t', loader), cache.load('t', loader)]);

    expect(a).toBe('texture');
    expect(b).toBe('texture');
    expect(loader).toHaveBeenCalledOnce();
  });

  it('disposes finished assets on clear and forgets them', async () => {
    const cache = new AssetCache();
    const dispose = vi.fn();
    const asset = { name: 'crate' };
    await cache.load('crate', () => Promise.resolve(asset), dispose);

    cache.clear();

    expect(dispose).toHaveBeenCalledWith(asset);
    expect(cache.has('crate')).toBe(false);
  });

  it('cancels a load in progress and disposes it if it finishes late', async () => {
    const cache = new AssetCache();
    const dispose = vi.fn();
    let resolveLoad: (value: string) => void = () => undefined;
    const pending = cache.load(
      'slow',
      () =>
        new Promise<string>((resolve) => {
          resolveLoad = resolve;
        }),
      dispose,
    );

    cache.clear();
    resolveLoad('late asset');

    await expect(pending).rejects.toThrow('cancelled');
    expect(dispose).toHaveBeenCalledWith('late asset');
  });
});
