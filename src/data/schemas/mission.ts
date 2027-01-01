import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';
import { ConditionSchema, EffectSchema } from './narrative';

export const MissionTypeSchema = z.enum(['main', 'side']);
export const MissionCategorySchema = z.enum([
  'personal',
  'photography',
  'work',
  'community',
  'science',
  'faction',
]);

/** Gameplay events that can satisfy an authored objective without coupling it to a UI component. */
export const MissionObjectiveTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('interact'), targetId: IdSchema }),
  z.object({ type: z.literal('visit'), targetId: IdSchema }),
  z.object({ type: z.literal('photograph'), targetId: IdSchema }),
  z.object({ type: z.literal('collect'), targetId: IdSchema }),
  z.object({ type: z.literal('investigate'), targetId: IdSchema }),
  z.object({ type: z.literal('dialogue'), targetId: IdSchema }),
  z.object({ type: z.literal('return'), targetId: IdSchema }),
]);

export type MissionObjectiveTrigger = z.infer<typeof MissionObjectiveTriggerSchema>;

export const ObjectiveSchema = z.object({
  id: IdSchema,
  text: z.string().min(1),
  /** Optional objectives are tracked but do not block mission completion. */
  required: z.boolean().default(true),
  /** Event trigger for gameplay-driven progress. Conditions remain useful for flag-driven objectives. */
  trigger: MissionObjectiveTriggerSchema.optional(),
  completeWhen: ConditionSchema.optional(),
}).refine(
  (objective) => objective.trigger !== undefined || objective.completeWhen !== undefined,
  'an objective needs an event trigger or a completion condition',
);

export const MissionSchema = z.object({
  id: IdSchema,
  status: ContentStatusSchema,
  type: MissionTypeSchema.default('side'),
  category: MissionCategorySchema.optional(),
  chapterId: IdSchema.optional(),
  title: z.string().min(1),
  description: z.string().default(''),
  locations: z.array(IdSchema).default([]),
  characters: z.array(IdSchema).default([]),
  prerequisites: z.array(ConditionSchema).default([]),
  objectives: z.array(ObjectiveSchema).min(1),
  onStart: z.array(EffectSchema).default([]),
  onComplete: z.array(EffectSchema).default([]),
})
  .refine((mission) => hasUniqueIds(mission.objectives), 'objective ids must be unique')
  .refine(
    (mission) => mission.objectives.some((objective) => objective.required),
    'a mission needs at least one required objective',
  );

export const MissionListSchema = z.array(MissionSchema).refine(hasUniqueIds, 'mission ids must be unique');

export const MissionProgressStatusSchema = z.enum(['locked', 'active', 'completed']);
export const MissionProgressSchema = z.object({
  status: MissionProgressStatusSchema,
  completedObjectiveIds: z.array(IdSchema).default([]),
}).refine(
  (progress) => new Set(progress.completedObjectiveIds).size === progress.completedObjectiveIds.length,
  'completed objective ids must be unique',
);
export const MissionProgressMapSchema = z.record(IdSchema, MissionProgressSchema);

export type Objective = z.infer<typeof ObjectiveSchema>;
export type Mission = z.infer<typeof MissionSchema>;
export type MissionProgress = z.infer<typeof MissionProgressSchema>;
