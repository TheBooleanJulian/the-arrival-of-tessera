import { z } from 'zod';
import { ContentStatusSchema, IdSchema, hasUniqueIds } from './common';
import { DistrictIdSchema } from './district';

/**
 * Where a module's local origin sits. +Y is up and +Z is the module's front.
 * - base-centre: centre of the footprint, at the bottom.
 * - back-bottom-centre: centre of the back face, at the bottom. For parts mounted on a wall.
 */
export const KitPivotSchema = z.enum(['base-centre', 'back-bottom-centre']);

export const AssetKitModuleSchema = z.object({
  /** Also the name of the root node in the GLB, and the future chunk asset key. */
  id: IdSchema,
  status: ContentStatusSchema,
  label: z.string().min(1),
  /** Path below `public/`. */
  file: z.string().regex(/^assets\/models\/[a-z0-9-]+\/[a-z0-9-]+\.glb$/),
  pivot: KitPivotSchema,
  /** Width (X), height (Y) and depth (Z) of the visible geometry, in metres. */
  bounds: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  /** Number of collision proxy nodes, named `collision_01` upwards. */
  collisionBoxes: z.number().int().min(1),
  /** Names of the nodes gameplay may target. All other visible nodes are decorative. */
  interactiveNodes: z.array(z.string().regex(/^interactive_[a-z0-9-]+$/)).default([]),
});

export const AssetKitSchema = z.object({
  id: IdSchema,
  districtId: DistrictIdSchema,
  status: ContentStatusSchema,
  /** Script that generates the files. */
  source: z.string().min(1),
  modules: z
    .array(AssetKitModuleSchema)
    .min(1)
    .refine(hasUniqueIds, 'kit module ids must be unique'),
});

export type AssetKitModule = z.infer<typeof AssetKitModuleSchema>;
export type AssetKit = z.infer<typeof AssetKitSchema>;
