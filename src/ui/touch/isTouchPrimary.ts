/**
 * True when the primary pointer is a touchscreen (a phone or tablet). Touch controls and the
 * touch-specific control hints are shown only then. Desktop keeps keyboard and mouse.
 */
export function isTouchPrimary(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}
