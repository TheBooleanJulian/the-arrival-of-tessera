import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  moveAxesFromActions,
  planarVelocity,
  RUN_SPEED,
  WALK_SPEED,
} from '@/gameplay/player/playerMovement';
import { DEFAULT_ORBIT_SETTINGS, OrbitCamera } from '@/gameplay/camera/OrbitCamera';
import type { ActionId } from '@/data/schemas/input';

const held = (...actions: ActionId[]): ReadonlySet<ActionId> => new Set(actions);

describe('movement intent', () => {
  it('maps held actions to axes, with opposing keys cancelling', () => {
    expect(moveAxesFromActions(held('moveForward'))).toEqual({ forward: 1, strafe: 0 });
    expect(moveAxesFromActions(held('moveForward', 'moveBackward'))).toEqual({
      forward: 0,
      strafe: 0,
    });
    expect(moveAxesFromActions(held('moveRight'))).toEqual({ forward: 0, strafe: 1 });
  });

  it('moves toward -Z when forward is held and the camera has yaw 0', () => {
    const v = planarVelocity({ forward: 1, strafe: 0 }, 0, false);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(-WALK_SPEED);
  });

  it('moves toward +X when right is held and the camera has yaw 0', () => {
    const v = planarVelocity({ forward: 0, strafe: 1 }, 0, false);
    expect(v.x).toBeCloseTo(WALK_SPEED);
    expect(v.z).toBeCloseTo(0);
  });

  it('is camera-relative: forward follows the camera yaw', () => {
    // A quarter turn puts the camera on +X looking toward -X, so forward is -X.
    const v = planarVelocity({ forward: 1, strafe: 0 }, Math.PI / 2, false);
    expect(v.x).toBeCloseTo(-WALK_SPEED);
    expect(v.z).toBeCloseTo(0, 5);
  });

  it('does not make diagonal movement faster than straight movement', () => {
    const diagonal = planarVelocity({ forward: 1, strafe: 1 }, 0, false);
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(WALK_SPEED);
  });

  it('uses the run speed when sprinting', () => {
    const v = planarVelocity({ forward: 1, strafe: 0 }, 0, true);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(RUN_SPEED);
  });

  it('is zero with no input', () => {
    const v = planarVelocity({ forward: 0, strafe: 0 }, 1.2, true);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(0);
  });
});

describe('orbit camera', () => {
  it('starts at the default distance and pitch', () => {
    const camera = new OrbitCamera();
    expect(camera.distanceMetres).toBe(DEFAULT_ORBIT_SETTINGS.defaultDistance);
    expect(camera.pitchRadians).toBe(DEFAULT_ORBIT_SETTINGS.defaultPitch);
  });

  it('places the camera behind the player on +Z at yaw 0', () => {
    const camera = new OrbitCamera();
    const offset = camera.offset(new THREE.Vector3());
    expect(offset.x).toBeCloseTo(0);
    expect(offset.z).toBeGreaterThan(0);
    expect(offset.y).toBeGreaterThan(0);
  });

  it('keeps the offset at the orbit distance for any yaw and pitch', () => {
    const camera = new OrbitCamera();
    camera.applyInput({ x: 400, y: 120 }, 0);
    const offset = camera.offset(new THREE.Vector3());
    expect(offset.length()).toBeCloseTo(camera.distanceMetres);
  });

  it('clamps pitch and distance to their limits', () => {
    const camera = new OrbitCamera();
    camera.applyInput({ x: 0, y: 1e6 }, 1e6);
    expect(camera.pitchRadians).toBe(DEFAULT_ORBIT_SETTINGS.maxPitch);
    expect(camera.distanceMetres).toBe(DEFAULT_ORBIT_SETTINGS.maxDistance);

    camera.applyInput({ x: 0, y: -1e6 }, -1e6);
    expect(camera.pitchRadians).toBe(DEFAULT_ORBIT_SETTINGS.minPitch);
    expect(camera.distanceMetres).toBe(DEFAULT_ORBIT_SETTINGS.minDistance);
  });

  it('turns the view right when dragging right (camera moves left around the player)', () => {
    const camera = new OrbitCamera();
    camera.applyInput({ x: 100, y: 0 }, 0);
    expect(camera.yawRadians).toBeLessThan(0);
  });

  it('keeps the camera-relative forward and the camera offset consistent', () => {
    // Forward for the player points from the camera toward the focus (flattened to the ground).
    const camera = new OrbitCamera();
    camera.applyInput({ x: -300, y: 0 }, 0);
    const offset = camera.offset(new THREE.Vector3());
    const forward = planarVelocity({ forward: 1, strafe: 0 }, camera.yawRadians, false);
    expect(forward.x * -offset.x + forward.z * -offset.z).toBeGreaterThan(0);
  });
});
