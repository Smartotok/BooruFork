// Pause the AI feed for this session only: the setting itself is not changed.
const KEY = 'booru-ai-paused';

export function isAiPaused() {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function setAiPaused(on) {
  try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* private mode */ }
}
