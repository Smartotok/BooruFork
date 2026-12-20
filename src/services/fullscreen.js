/**
 * Real full screen: hides the phone's status and navigation bars.
 *
 * On Android the native shell (MainActivity) exposes `window.BooruNative`.
 * Without it (browser / older build) we fall back to the web Fullscreen API.
 * Either way the app hides its own buttons separately, so this is best-effort.
 */
export function setSystemFullscreen(on) {
  try {
    if (typeof window === 'undefined') return false;
    if (window.BooruNative && typeof window.BooruNative.setFullscreen === 'function') {
      window.BooruNative.setFullscreen(!!on);
      return true;
    }
    const doc = typeof document !== 'undefined' ? document : null;
    if (!doc) return false;
    if (on) {
      const el = doc.documentElement;
      if (el && el.requestFullscreen && !doc.fullscreenElement) {
        const p = el.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
        return true;
      }
    } else if (doc.fullscreenElement && doc.exitFullscreen) {
      const p = doc.exitFullscreen();
      if (p && p.catch) p.catch(() => {});
      return true;
    }
  } catch { /* best effort */ }
  return false;
}
