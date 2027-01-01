import { z } from 'zod';

/** PROPOSED/CANON/TBD status from README.md. Placeholder content must never ship as canon. */
export const ContentStatusSchema = z.enum(['canon', 'proposed', 'placeholder']);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

/** Stable content id: lowercase words joined by hyphens, e.g. "old-harbour". */
export const IdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'ids use lowercase letters, digits and hyphens');

/** Narrative flag key: dot-separated segments, e.g. "eastbank.kitchen.tessera-seen". */
export const FlagKeySchema = z
  .string()
  .regex(
    /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)*$/,
    'flag keys are dot-separated lowercase segments',
  );

export const FlagValueSchema = z.union([z.boolean(), z.number(), z.string()]);

/**
 * Parses content or persisted data and throws a readable error that names what was being read.
 * Used at module load for authored content, so a broken file fails fast instead of at runtime.
 */
export function parseContent<Schema extends z.ZodType>(
  schema: Schema,
  value: unknown,
  label: string,
): z.output<Schema> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(`Invalid ${label}: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function hasUniqueIds(items: readonly { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}
