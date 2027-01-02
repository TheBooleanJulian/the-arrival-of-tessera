import { describe, expect, it } from 'vitest';
import type { Interactable } from '@/gameplay/interaction/interactables';
import { findPhotoTarget, isInFrame, viewForward } from '@/gameplay/photography/framing';

const ORIGIN = [0, 0, 0] as const;

function evidence(id: string, position: readonly [number, number, number]): Interactable {
  return { id, kind: 'evidence', targetId: id, position, radius: 2, label: id };
}

describe('viewForward', () => {
  it('looks toward -Z at yaw 0, as OrbitCamera does', () => {
    const forward = viewForward(0);
    expect(forward.x).toBeCloseTo(0);
    expect(forward.z).toBeCloseTo(-1);
  });

  it('turns to -X when yawed a quarter turn', () => {
    const forward = viewForward(Math.PI / 2);
    expect(forward.x).toBeCloseTo(-1);
    expect(forward.z).toBeCloseTo(0);
  });
});

describe('isInFrame', () => {
  it('frames a target straight ahead within range', () => {
    expect(isInFrame([0, 0, -5], ORIGIN, 0)).toBe(true);
  });

  it('does not frame a target behind the camera', () => {
    expect(isInFrame([0, 0, 5], ORIGIN, 0)).toBe(false);
  });

  it('does not frame a target beyond the photo range', () => {
    expect(isInFrame([0, 0, -11], ORIGIN, 0)).toBe(false);
  });

  it('frames a target inside the half-angle, and not one outside it', () => {
    expect(isInFrame([2, 0, -5], ORIGIN, 0)).toBe(true);
    expect(isInFrame([5, 0, -2], ORIGIN, 0)).toBe(false);
  });

  it('follows the camera yaw', () => {
    expect(isInFrame([-5, 0, 0], ORIGIN, Math.PI / 2)).toBe(true);
    expect(isInFrame([0, 0, -5], ORIGIN, Math.PI / 2)).toBe(false);
  });

  it("never frames the player's own position", () => {
    expect(isInFrame(ORIGIN, ORIGIN, 0)).toBe(false);
  });

  it('ignores height when measuring range and angle', () => {
    expect(isInFrame([0, 9, -5], ORIGIN, 0)).toBe(true);
  });
});

describe('findPhotoTarget', () => {
  it('returns the nearest evidence in frame', () => {
    const near = evidence('near', [0, 0, -3]);
    const far = evidence('far', [0, 0, -8]);
    expect(findPhotoTarget(ORIGIN, 0, [far, near])?.id).toBe('near');
  });

  it('skips evidence that is out of frame even when it is nearer', () => {
    const offToTheSide = evidence('side', [5, 0, -1]);
    const ahead = evidence('ahead', [0, 0, -8]);
    expect(findPhotoTarget(ORIGIN, 0, [offToTheSide, ahead])?.id).toBe('ahead');
  });

  it('only documents evidence, never dialogue targets', () => {
    const guide: Interactable = {
      id: 'guide',
      kind: 'dialogue',
      targetId: 'guide',
      position: [0, 0, -3],
      radius: 2,
      label: 'the guide',
    };
    expect(findPhotoTarget(ORIGIN, 0, [guide])).toBeNull();
  });

  it('returns null when nothing documentable is in frame', () => {
    // At yaw 0 the camera looks toward -Z, so something on +Z is behind it.
    expect(findPhotoTarget(ORIGIN, 0, [evidence('behind', [0, 0, 3])])).toBeNull();
  });
});
