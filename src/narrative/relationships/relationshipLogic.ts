import type {
  RelationshipDimension,
  RelationshipMap,
  RelationshipState,
} from '@/data/schemas/relationship';
import { RelationshipStateSchema } from '@/data/schemas/relationship';
import { clamp } from '@/shared/math';

export const NEUTRAL_RELATIONSHIP: RelationshipState = RelationshipStateSchema.parse({
  trust: 0,
  respect: 0,
  cooperation: 0,
  closeness: 0,
});

/** Applies one authored relationship change without mutating the source map. */
export function applyRelationshipDelta(
  relationships: RelationshipMap,
  characterId: string,
  dimension: RelationshipDimension,
  delta: number,
): RelationshipMap {
  if (!Number.isFinite(delta)) throw new Error('Relationship delta must be finite');
  const current = relationships[characterId] ?? NEUTRAL_RELATIONSHIP;
  const next = RelationshipStateSchema.parse({
    ...current,
    [dimension]: clamp(current[dimension] + Math.trunc(delta), -100, 100),
  });
  return { ...relationships, [characterId]: next };
}

/** Returns a relationship band for authored dialogue/scene conditions, not a player-facing score. */
export function relationshipBand(value: number): 'strained' | 'neutral' | 'positive' {
  if (value <= -34) return 'strained';
  if (value >= 34) return 'positive';
  return 'neutral';
}
