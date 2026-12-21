// "Эти арты вам могут понравиться": a grid of fresh arts that never repeats.
import { profileKey } from './profileKey.js';
import { postKey } from './postKey.js';

const KEY = () => profileKey('booru-ai-tiles-shown');
const MAX_SHOWN = 1500;

export function readShown() {
  try { const v = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function addShown(keys) {
  const merged = [...new Set([...readShown(), ...keys])].slice(-MAX_SHOWN);
  try { localStorage.setItem(KEY(), JSON.stringify(merged)); } catch { /* ignore */ }
}
export function resetShown() { try { localStorage.removeItem(KEY()); } catch { /* ignore */ } }

/** Up to n posts with a picture that were neither shown before nor already viewed. */
export function pickFresh(posts, shown, viewed, n = 6) {
  const seen = new Set([...(shown || []), ...(viewed || [])]);
  const out = [];
  for (const p of posts || []) {
    if (!p || !p.id || !(p.preview_file_url || p.sample_url)) continue;
    const key = `${p.source}|${p.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
    if (out.length >= n) break;
  }
  return out;
}
export { postKey };
