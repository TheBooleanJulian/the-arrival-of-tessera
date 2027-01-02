/**
 * Fullscreen and landscape lock for play, as in Straits Run. Browsers only allow this from a user
 * gesture, so callers invoke it directly from a click handler. Any refusal is ignored: the game is
 * still playable in the browser tab.
 */

let ours = false;

export function enterFullscreen(): void {
  if (typeof document === 'undefined') return;
  const page = document.documentElement;
  if (typeof page.requestFullscreen === 'function' && !document.fullscreenElement) {
    page
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => {
        ours = true;
        lockLandscape();
      })
      .catch(() => {
        // Fullscreen was refused (for example in an iframe or a test runner). Play in the tab.
      });
  } else if (document.fullscreenElement) {
    lockLandscape();
  }
}

function lockLandscape(): void {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (orientation: string) => Promise<void>;
  };
  try {
    void orientation.lock?.('landscape').catch(() => {
      // Orientation lock is not supported on every browser or device.
    });
  } catch {
    // Ignore: orientation lock is best effort.
  }
}

/** True when the fullscreen exit came from leaving a fullscreen session this app requested. */
export function wasOurFullscreen(): boolean {
  if (document.fullscreenElement) return false;
  const was = ours;
  ours = false;
  return was;
}
