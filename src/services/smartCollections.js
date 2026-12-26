// Smart collections: a collection that refills itself with new arts for a tag query.
import BooruService from './BooruService.js';
import { loadCollections, saveCollections, MAX_POSTS_PER_COLLECTION } from './collections.js';
import { postKey } from './postKey.js';
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-smart-collections');
export function loadSmart() {
  try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
}
export function saveSmart(list) { try { localStorage.setItem(KEY(), JSON.stringify(list.slice(0, 10))); } catch { /* ignore */ } }

/** Pure: adds the posts that are not in the collection yet (newest first), within the limit. */
export function mergeFresh(collection, fresh) {
  const have = new Set(collection.posts.map(postKey));
  const add = fresh.filter(p => p && p.id && !have.has(postKey(p)));
  return { ...collection, posts: [...add, ...collection.posts].slice(0, MAX_POSTS_PER_COLLECTION), _added: add.length };
}

/** Fetches one rule's query and fills its collection. Returns how many arts were added. */
export async function refreshSmart(rule) {
  const list = await loadCollections();
  const col = list.find(c => c.id === rule.id);
  if (!col) return 0;
  const fresh = await BooruService.getPosts({ tags: rule.tags, page: 1, limit: 30, skipSort: true });
  const { _added, ...merged } = mergeFresh(col, fresh || []);
  if (_added) await saveCollections(list.map(c => (c.id === col.id ? merged : c)));
  return _added;
}

/** Once every 12 hours, quietly. */
export async function refreshAllSmart() {
  const last = Number(localStorage.getItem('booru-smart-last') || 0);
  if (Date.now() - last < 12 * 3600 * 1000) return;
  localStorage.setItem('booru-smart-last', String(Date.now()));
  for (const rule of loadSmart()) { try { await refreshSmart(rule); } catch { /* next time */ } }
}
