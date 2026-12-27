// Pools the user starred, kept on the device.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-fav-pools');
export function loadFavPools() {
  try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
}
export const isFavPool = id => loadFavPools().some(p => String(p.id) === String(id));
/** Adds or removes a pool. Returns true when it is a favourite now. */
export function toggleFavPool(pool) {
  const list = loadFavPools();
  const has = list.some(p => String(p.id) === String(pool.id));
  const next = has ? list.filter(p => String(p.id) !== String(pool.id)) : [...list, { id: pool.id, name: String(pool.name || '').slice(0, 80), post_count: pool.post_count || 0 }];
  try { localStorage.setItem(KEY(), JSON.stringify(next.slice(0, 100))); } catch { /* ignore */ }
  return !has;
}
