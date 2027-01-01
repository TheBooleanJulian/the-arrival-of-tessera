import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';
import { ConditionSchema, EffectSchema } from './narrative';

export const DialogueOptionSchema = z.object({
  id: IdSchema,
  text: z.string().min(1),
  /** Node to continue to, or null to end the conversation. */
  next: IdSchema.nullable(),
  conditions: z.array(ConditionSchema).default([]),
  /** Evidence ids the player must have discovered before this option appears. */
  requiresEvidence: z.array(IdSchema).default([]),
  effects: z.array(EffectSchema).default([]),
});

export const DialogueNodeSchema = z.object({
  id: IdSchema,
  /** Character id, or null for narration. */
  speaker: IdSchema.nullable(),
  text: z.string().min(1),
  /** Continue automatically when there are no options. Null ends the conversation. */
  next: IdSchema.nullable().default(null),
  options: z.array(DialogueOptionSchema).default([]),
  effects: z.array(EffectSchema).default([]),
});

export const DialogueGraphSchema = z
  .object({
    id: IdSchema,
    status: ContentStatusSchema,
    startNodeId: IdSchema,
    nodes: z.array(DialogueNodeSchema).min(1),
  })
  .refine((graph) => hasUniqueIds(graph.nodes), 'dialogue node ids must be unique');

export type DialogueOption = z.infer<typeof DialogueOptionSchema>;
export type DialogueNode = z.infer<typeof DialogueNodeSchema>;
export type DialogueGraph = z.infer<typeof DialogueGraphSchema>;
