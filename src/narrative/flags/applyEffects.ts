import type { Effect } from '@/data/schemas/narrative';
import type { FlagState } from '@/narrative/conditions/evaluateCondition';
import type { FlagValue } from '@/shared/types/primitives';

export type FlagMap = Record<string, FlagValue>;

/** Pure: returns a new flag map. The input is never mutated. */
export function applyEffect(flags: FlagState, effect: Effect): FlagMap {
  switch (effect.type) {
    case 'setFlag':
      return { ...flags, [effect.key]: effect.value };
    case 'incrementFlag': {
      const current = flags[effect.key];
      const base = typeof current === 'number' ? current : 0;
      return { ...flags, [effect.key]: base + effect.by };
    }
  }
}

export function applyEffects(flags: FlagState, effects: readonly Effect[]): FlagMap {
  return effects.reduce<FlagMap>((acc, effect) => applyEffect(acc, effect), { ...flags });
}
