import type { Condition } from '@/data/schemas/narrative';
import type { FlagValue } from '@/shared/types/primitives';

export type FlagState = Readonly<Record<string, FlagValue>>;

/** Pure: the same flags always give the same answer. Unset flags compare as not equal or not at least. */
export function evaluateCondition(condition: Condition, flags: FlagState): boolean {
  switch (condition.type) {
    case 'flagEquals':
      return flags[condition.key] === condition.value;
    case 'flagAtLeast': {
      const current = flags[condition.key];
      return typeof current === 'number' && current >= condition.value;
    }
    case 'all':
      return condition.conditions.every((child) => evaluateCondition(child, flags));
    case 'any':
      return condition.conditions.some((child) => evaluateCondition(child, flags));
    case 'not':
      return !evaluateCondition(condition.condition, flags);
  }
}
