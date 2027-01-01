import { z } from 'zod';
import { FlagKeySchema, FlagValueSchema } from './common';
import type { FlagValue } from '@/shared/types/primitives';

/**
 * Conditions gate dialogue options, mission prerequisites and objective completion.
 * Empty `all` is true; empty `any` is false.
 */
export type Condition =
  | { type: 'flagEquals'; key: string; value: FlagValue }
  | { type: 'flagAtLeast'; key: string; value: number }
  | { type: 'all'; conditions: Condition[] }
  | { type: 'any'; conditions: Condition[] }
  | { type: 'not'; condition: Condition };

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('flagEquals'), key: FlagKeySchema, value: FlagValueSchema }),
    z.object({ type: z.literal('flagAtLeast'), key: FlagKeySchema, value: z.number() }),
    z.object({ type: z.literal('all'), conditions: z.array(ConditionSchema) }),
    z.object({ type: z.literal('any'), conditions: z.array(ConditionSchema) }),
    z.object({ type: z.literal('not'), condition: ConditionSchema }),
  ]),
);

/** Effects change narrative state when a dialogue option, node or mission completes. */
export const EffectSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('setFlag'), key: FlagKeySchema, value: FlagValueSchema }),
  z.object({ type: z.literal('incrementFlag'), key: FlagKeySchema, by: z.number().int() }),
]);

export type Effect = z.infer<typeof EffectSchema>;
