import { describe, expect, it } from 'vitest';
import { DEFAULT_INPUT_BINDINGS } from '@/data/config/defaultBindings';
import { ACTION_IDS, PRESS_ACTIONS } from '@/data/schemas/input';
import {
  bindingsFromCodes,
  pressActionsForCode,
  rebindAction,
  resolveHeldActions,
} from '@/engine/input/bindings';

describe('key bindings', () => {
  it('holds an action while any of its keys is down', () => {
    expect(resolveHeldActions(DEFAULT_INPUT_BINDINGS, new Set(['KeyW'])).has('moveForward')).toBe(
      true,
    );
    expect(resolveHeldActions(DEFAULT_INPUT_BINDINGS, new Set(['ShiftRight'])).has('sprint')).toBe(
      true,
    );
    expect(resolveHeldActions(DEFAULT_INPUT_BINDINGS, new Set()).size).toBe(0);
  });

  it('triggers one-shot actions only for press actions', () => {
    expect(pressActionsForCode(DEFAULT_INPUT_BINDINGS, 'KeyE')).toEqual(['interact']);
    expect(pressActionsForCode(DEFAULT_INPUT_BINDINGS, 'KeyW')).toEqual([]);
  });

  it('leaves pause to the shell, so Escape is bound to nothing in the game', () => {
    expect(ACTION_IDS).not.toContain('pause');
    for (const action of PRESS_ACTIONS) {
      expect(ACTION_IDS).toContain(action);
    }
    const everyCode = Object.values(DEFAULT_INPUT_BINDINGS).flat();
    expect(everyCode).not.toContain('Escape');
  });

  it('rebinds one action and keeps the others', () => {
    const next = rebindAction(DEFAULT_INPUT_BINDINGS, 'interact', ['KeyR']);
    expect(next.interact).toEqual(['KeyR']);
    expect(next.capturePhoto).toEqual(DEFAULT_INPUT_BINDINGS.capturePhoto);
  });

  it('never rebinds an action to no keys at all', () => {
    expect(() => rebindAction(DEFAULT_INPUT_BINDINGS, 'interact', [])).toThrow();
  });

  it('builds game bindings from the shell, falling back to defaults for an empty action', () => {
    const bindings = bindingsFromCodes(
      (action) => (action === 'interact' ? ['KeyR'] : action === 'openPhone' ? [] : ['KeyX']),
      DEFAULT_INPUT_BINDINGS,
    );
    expect(bindings.interact).toEqual(['KeyR']);
    expect(bindings.openPhone).toEqual(DEFAULT_INPUT_BINDINGS.openPhone);
    expect(bindings.moveForward).toEqual(['KeyX']);
  });
});
