// How many arts the app loads when it opens (the first feed request). Per profile.
import { profileKey } from './profileKey.js';
export const START_COUNTS = [10, 20, 40, 60, 100];
export function loadStartCount() {
  try {
    const v = Number(localStorage.getItem(profileKey('booru-start-count')));
    return START_COUNTS.includes(v) ? v : 40;
  } catch { return 40; }
}
export function saveStartCount(n) {
  try { localStorage.setItem(profileKey('booru-start-count'), String(START_COUNTS.includes(Number(n)) ? Number(n) : 40)); } catch { /* ignore */ }
}
