import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';
import { ConditionSchema, EffectSchema } from './narrative';

/** An objective completes when its condition becomes true against narrative flags. */
export const ObjectiveSchema = z.object({
  id: IdSchema,
  text: z.string().min(1),
  completeWhen: ConditionSchema,
});

export const MissionSchema = z
  .object({
    id: IdSchema,
    status: ContentStatusSchema,
    title: z.string().min(1),
    prerequisites: z.array(ConditionSchema).default([]),
    objectives: z.array(ObjectiveSchema).min(1),
    onComplete: z.array(EffectSchema).default([]),
  })
  .refine((mission) => hasUniqueIds(mission.objectives), 'objective ids must be unique');

export const MissionListSchema = z
  .array(MissionSchema)
  .refine(hasUniqueIds, 'mission ids must be unique');

export type Objective = z.infer<typeof ObjectiveSchema>;
export type Mission = z.infer<typeof MissionSchema>;
