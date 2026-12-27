// Main feed made only of the arts the AI remembered ("loved"). Off by default.
import { profileKey } from './profileKey.js';
import { loadLoved } from './lovedArts.js';

const KEY = () => profileKey('booru-loved-only');
export function isLovedOnly() { try { return localStorage.getItem(KEY()) === 'on'; } catch { return false; } }
export function setLovedOnly(on) { try { localStorage.setItem(KEY(), on ? 'on' : 'off'); } catch { /* ignore */ } }

let cache = []; let queue = []; let cacheKey = '';

const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Next batch (up to n) of loved arts in random order; starts over when all were shown. */
export async function nextLovedBatch(adapters, n = 10) {
  const loved = loadLoved();
  if (!loved.length) return [];
  const key = loved.map(l => l.key).join(',');
  if (key !== cacheKey) {
    cacheKey = key; cache = []; queue = [];
    for (const l of loved) {
      try {
        const ad = adapters.find(a => a.name === l.source || a.source === l.source) || adapters[0];
        const rows = ad ? await ad.getPosts({ tags: `id:${l.id}`, page: 1, limit: 1, skipSort: true }) : [];
        if (rows && rows[0]) cache.push(rows[0]);
      } catch { /* skip */ }
    }
  }
  if (!cache.length) return [];
  if (!queue.length) queue = shuffle(cache);
  return queue.splice(0, n);
}
