import { horizontalDistance, type Interactable, type Vec3 } from '../interaction/interactables';

/**
 * Photography rules for the phone camera. These are placeholder values for the test scene. Final
 * lens, range and framing rules are design decisions still open.
 */
export const PHOTO_MAX_RANGE_METRES = 10;
/** Half of the horizontal angle of view, in degrees. */
export const PHOTO_HALF_ANGLE_DEGREES = 30;

/**
 * Pure: the forward direction on the ground plane for a camera yaw. This matches OrbitCamera: at
 * yaw 0 the camera sits on +Z and looks toward -Z.
 */
export function viewForward(yawRadians: number): { x: number; z: number } {
  return { x: -Math.sin(yawRadians), z: -Math.cos(yawRadians) };
}

/**
 * Pure: whether a target is in frame. It must be within range and inside the angle of view, measured
 * on the ground plane from the player's focus point. Occlusion is not modelled yet.
 */
export function isInFrame(
  target: Vec3,
  focus: Vec3,
  yawRadians: number,
  maxRange: number = PHOTO_MAX_RANGE_METRES,
  halfAngleDegrees: number = PHOTO_HALF_ANGLE_DEGREES,
): boolean {
  const distance = horizontalDistance(target, focus);
  if (distance > maxRange || distance === 0) return false;
  const forward = viewForward(yawRadians);
  const dx = (target[0] - focus[0]) / distance;
  const dz = (target[2] - focus[2]) / distance;
  const cosine = dx * forward.x + dz * forward.z;
  return cosine >= Math.cos((halfAngleDegrees * Math.PI) / 180);
}

/**
 * Pure: the evidence target the camera should photograph. Only evidence in frame counts. The nearest
 * one wins. Returns null when nothing in frame can be documented.
 */
export function findPhotoTarget(
  focus: Vec3,
  yawRadians: number,
  interactables: readonly Interactable[],
): Interactable | null {
  let best: Interactable | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const interactable of interactables) {
    if (interactable.kind !== 'evidence') continue;
    if (!isInFrame(interactable.position, focus, yawRadians)) continue;
    const distance = horizontalDistance(focus, interactable.position);
    if (distance < bestDistance) {
      best = interactable;
      bestDistance = distance;
    }
  }
  return best;
}
