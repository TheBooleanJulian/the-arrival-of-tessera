import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';

export const RESEARCH_STAGES = [
  'measurement',
  'replication',
  'model',
  'controlled-interaction',
  'prototype',
  'pilot',
  'deployed',
  'future-research',
] as const;
export const ResearchStageSchema = z.enum(RESEARCH_STAGES);
export const ResearchRecordSchema = z.object({
  id: IdSchema,
  status: ContentStatusSchema,
  title: z.string().min(1),
  stage: ResearchStageSchema,
  sourceId: IdSchema,
  method: z.string().min(1),
  observation: z.string().min(1),
  uncertainty: z.string().min(1),
  interpretation: z.string().min(1).optional(),
  independent: z.boolean().default(false),
  evidenceIds: z.array(IdSchema).default([]),
});
export const ResearchRecordListSchema = z
  .array(ResearchRecordSchema)
  .refine(hasUniqueIds, 'research record ids must be unique');
export const ResearchHypothesisSchema = z.object({
  id: IdSchema,
  status: ContentStatusSchema,
  title: z.string().min(1),
  explanation: z.string().min(1),
  requiredEvidenceIds: z.array(IdSchema).min(1),
  requiredIndependentSources: z.number().int().positive().default(1),
});
export const CapabilitySchema = z
  .object({
    id: IdSchema,
    status: ContentStatusSchema,
    title: z.string().min(1),
    stage: ResearchStageSchema,
    constraints: z.array(z.string().min(1)).min(1),
    availableIn2042: z.boolean(),
  })
  .superRefine((capability, ctx) => {
    if (capability.stage === 'future-research' && capability.availableIn2042) {
      ctx.addIssue({
        code: 'custom',
        path: ['availableIn2042'],
        message: 'future research capabilities cannot be available in 2042',
      });
    }
  });
export type ResearchRecord = z.infer<typeof ResearchRecordSchema>;
export type ResearchHypothesis = z.infer<typeof ResearchHypothesisSchema>;
export type TesseraCapability = z.infer<typeof CapabilitySchema>;
