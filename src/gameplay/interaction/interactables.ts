/** World position in metres, Y up. */
export type Vec3 = readonly [number, number, number];

export const INTERACTABLE_KINDS = ['dialogue', 'evidence'] as const;
export type InteractableKind = (typeof INTERACTABLE_KINDS)[number];

/**
 * Something the player can act on in the world. `targetId` points into content: a dialogue graph
 * for `dialogue`, an evidence record for `evidence`. Placement is scene data, not narrative data.
 */
export interface Interactable {
  readonly id: string;
  readonly kind: InteractableKind;
  readonly targetId: string;
  readonly position: Vec3;
  /** How close the player must be, in metres, before the interaction is offered. */
  readonly radius: number;
  /** Short name shown in the prompt, such as "the guide". */
  readonly label: string;
}

/** Pure: distance on the ground plane, ignoring height. */
export function horizontalDistance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

/**
 * Pure: the closest interactable whose radius covers the player. Returns null when none is in reach.
 * Ties go to the earlier entry in the list, so placement order is predictable.
 */
export function nearestInteractable(
  playerPosition: Vec3,
  interactables: readonly Interactable[],
): Interactable | null {
  let best: Interactable | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const interactable of interactables) {
    const distance = horizontalDistance(playerPosition, interactable.position);
    if (distance <= interactable.radius && distance < bestDistance) {
      best = interactable;
      bestDistance = distance;
    }
  }
  return best;
}
