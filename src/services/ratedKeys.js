// Keys of every liked / disliked / favorited art. Reading all those rows (each carries
// the whole post) took very long with thousands of marks, so the key list is cached and
// only newer rows are read; a full read happens at most every 6 hours (it also drops
// marks that were taken back).
import StorageService from './StorageService';
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-rated-keys');
const FULL_EVERY_MS = 6 * 60 * 60 * 1000;
const TYPES = ['like', 'dislike', 'favorite'];

export const keyOfRow = r => (r.source ? `${r.source}|${r.postId}` : String(r.postId));

function readCache() {
  try { const v = JSON.parse(localStorage.getItem(KEY()) || 'null'); return v && Array.isArray(v.keys) ? v : null; } catch { return null; }
}

export async function loadRatedKeySet(now = Date.now()) {
  const cache = readCache();
  const startedAt = now - 1000; // rows written while reading are picked up next time
  let keys;
  let full = now;
  if (cache && now - (cache.full || 0) < FULL_EVERY_MS) {
    keys = new Set(cache.keys);
    full = cache.full;
    const fresh = await StorageService.getRecentInteractions(cache.at);
    for (const r of fresh) if (TYPES.includes(r.type)) keys.add(keyOfRow(r));
  } else {
    keys = new Set((await StorageService.getInteractions(TYPES)).map(keyOfRow));
  }
  try { localStorage.setItem(KEY(), JSON.stringify({ keys: [...keys], at: startedAt, full })); } catch { /* too big: next time full read */ }
  return keys;
}
