// TikTok mode can use a light background instead of black (saved on this phone).
const KEY = 'booru-tt-light';
export function ttLight() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function applyTtTheme() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('tt-light', ttLight());
  document.documentElement.classList.toggle('tt-noring', ttNoRing());
}
export function setTtLight(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ }
  applyTtTheme();
}

// Remove the outline around TikTok action buttons (like, favourite...)
const RING_KEY = 'booru-tt-noring';
export function ttNoRing() { try { return localStorage.getItem(RING_KEY) === '1'; } catch { return false; } }
export function setTtNoRing(on) {
  try { localStorage.setItem(RING_KEY, on ? '1' : '0'); } catch { /* ignore */ }
  applyTtTheme();
}
