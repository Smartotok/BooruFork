// Favorite authors and tags with the largest share (in percent) they may take in the feed.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-favorite-share');
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '_');

export function loadShare() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; return { artists: o.artists || {}, tags: o.tags || {} }; } catch { return { artists: {}, tags: {} }; }
}
export function saveShare(share) { try { localStorage.setItem(KEY(), JSON.stringify(share)); } catch { /* ignore */ } }
export function setShare(kind, name, pct) {
  const s = loadShare(); const k = norm(name); if (!k) return s;
  if (pct == null || pct === '' || Number(pct) <= 0) delete s[kind][k]; else s[kind][k] = Math.min(100, Math.max(0.1, Math.round(Number(pct) * 10) / 10));
  saveShare(s); return s;
}

/**
 * Keeps each favorite within its share of the batch: at most pct% of the posts
 * may carry that author/tag. Extra posts are moved to the end, not thrown away.
 */
export function applyShares(posts, share = loadShare()) {
  const art = Object.entries(share.artists), tg = Object.entries(share.tags);
  if (!posts || !posts.length || (!art.length && !tg.length)) return posts;
  const n = posts.length; const count = {}; const keep = []; const later = [];
  const has = (str, k) => (` ${String(str || '').toLowerCase()} `).includes(` ${k} `);
  for (const p of posts) {
    let ok = true; const hits = [];
    for (const [k, pct] of art) if (has(p.tag_string_artist, k)) hits.push(['a:' + k, pct]);
    for (const [k, pct] of tg) if (has(p.tag_string, k)) hits.push(['t:' + k, pct]);
    for (const [id, pct] of hits) if ((count[id] || 0) >= Math.max(pct === 0 ? 0 : 1, Math.floor(n * pct / 100))) { ok = false; break; }
    if (ok) { hits.forEach(([id]) => { count[id] = (count[id] || 0) + 1; }); keep.push(p); } else later.push(p);
  }
  return [...keep, ...later];
}
