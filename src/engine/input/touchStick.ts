import type { ActionId } from '@/data/schemas/input';

/** Stick deflection below this fraction of its radius is ignored, so a resting thumb does not move. */
export const STICK_DEAD_ZONE = 0.2;

/**
 * Converts a pointer offset from the stick centre (CSS pixels, screen y points down) into a vector in
 * the unit circle. Positive x is right and positive y is up. Offsets beyond the radius are clamped.
 */
export function stickVector(dx: number, dy: number, radius: number): { x: number; y: number } {
  if (radius <= 0) return { x: 0, y: 0 };
  const length = Math.hypot(dx, dy);
  const scale = length > radius ? radius / length : 1;
  const x = (dx * scale) / radius;
  const y = (-dy * scale) / radius;
  // Adding zero turns -0 into 0, so a centred stick reads as exactly (0, 0).
  return { x: x + 0, y: y + 0 };
}

/**
 * Maps a stick vector to held movement actions. Up is forward, and left and right strafe. Diagonals
 * hold two actions. The dead zone keeps small deflections from moving the player.
 */
export function stickToHeldActions(
  x: number,
  y: number,
  deadZone: number = STICK_DEAD_ZONE,
): Set<ActionId> {
  const held = new Set<ActionId>();
  if (y > deadZone) held.add('moveForward');
  if (y < -deadZone) held.add('moveBackward');
  if (x < -deadZone) held.add('moveLeft');
  if (x > deadZone) held.add('moveRight');
  return held;
}
