/** Clamps `value` to the inclusive range [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Wraps an angle in radians into the range [-PI, PI). */
export function wrapAngle(radians: number): number {
  const turn = Math.PI * 2;
  const wrapped = (((radians + Math.PI) % turn) + turn) % turn;
  return wrapped - Math.PI;
}

export const DEG_PER_RAD = 180 / Math.PI;
