import type { ActionId } from '@/data/schemas/input';

/** Walk and run speeds in metres per second. Placeholder tuning values, not final design numbers. */
export const WALK_SPEED = 2.2;
export const RUN_SPEED = 4.6;

export interface MoveAxes {
  /** +1 forward, -1 backward. */
  forward: number;
  /** +1 right, -1 left. */
  strafe: number;
}

export interface PlanarVelocity {
  x: number;
  z: number;
}

export function moveAxesFromActions(held: ReadonlySet<ActionId>): MoveAxes {
  const forward = (held.has('moveForward') ? 1 : 0) - (held.has('moveBackward') ? 1 : 0);
  const strafe = (held.has('moveRight') ? 1 : 0) - (held.has('moveLeft') ? 1 : 0);
  return { forward, strafe };
}

/**
 * Pure: converts held movement into a ground velocity relative to the camera. Diagonal input is
 * normalised so it is not faster than straight input.
 *
 * With camera yaw 0 the camera sits on +Z looking toward -Z, so "forward" is (0, -1) and "right" is
 * (+1, 0). The yaw convention matches OrbitCamera.
 */
export function planarVelocity(axes: MoveAxes, cameraYaw: number, sprint: boolean): PlanarVelocity {
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  const rightX = Math.cos(cameraYaw);
  const rightZ = -Math.sin(cameraYaw);

  let x = forwardX * axes.forward + rightX * axes.strafe;
  let z = forwardZ * axes.forward + rightZ * axes.strafe;
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }

  const speed = sprint ? RUN_SPEED : WALK_SPEED;
  return { x: x * speed, z: z * speed };
}
