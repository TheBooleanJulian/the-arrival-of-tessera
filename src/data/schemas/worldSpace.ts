import { z } from 'zod';
import { DistrictIdSchema } from './district';
import { IdSchema } from './common';

/** Authored modular space metadata. Coordinates are metres in a district-local frame. */
export const WorldChunkSchema = z.object({
  id: IdSchema,
  districtId: DistrictIdSchema,
  label: z.string().min(1),
  origin: z.tuple([z.number(), z.number(), z.number()]),
  bounds: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  assetKeys: z.array(IdSchema).default([]),
  neighbours: z.array(IdSchema).default([]),
});

export const DistrictWorldSchema = z
  .object({
    id: DistrictIdSchema,
    displayName: z.string().min(1),
    description: z.string().min(1),
    visualKit: z.enum(['residential', 'commercial', 'industrial', 'research', 'waterfront']),
    chunks: z.array(WorldChunkSchema).min(1),
  })
  .superRefine((district, ctx) => {
    const ids = district.chunks.map((chunk) => chunk.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: 'custom', message: 'chunk ids must be unique within a district' });
    const known = new Set(ids);
    district.chunks.forEach((chunk, index) => {
      if (chunk.districtId !== district.id)
        ctx.addIssue({
          code: 'custom',
          path: ['chunks', index, 'districtId'],
          message: 'chunk district must match its parent',
        });
      chunk.neighbours.forEach((id) => {
        if (!known.has(id))
          ctx.addIssue({
            code: 'custom',
            path: ['chunks', index, 'neighbours'],
            message: 'unknown neighbour chunk: ' + id,
          });
      });
    });
  });

export type WorldChunk = z.infer<typeof WorldChunkSchema>;
export type DistrictWorld = z.infer<typeof DistrictWorldSchema>;
