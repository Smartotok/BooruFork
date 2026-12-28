// TikTok mode can use a light background instead of black (saved on this phone).
const KEY = 'booru-tt-light';
export function ttLight() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function applyTtTheme() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('tt-light', ttLight());
}
export function setTtLight(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ }
  applyTtTheme();
}
