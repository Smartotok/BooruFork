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

// Each favorite earns credit per batch: pct% of the batch size. A post with that
// favorite costs one credit, so 0.5% still gets an art every 200 posts. Posts without
// credit wait in a queue and come back first in the next batch.
const credit = {};
function loadAdoredNames() { try { const o = JSON.parse(localStorage.getItem(profileKey('booru-adored')) || '{}') || {}; return Array.isArray(o.artists) ? o.artists : []; } catch { return []; } }
const waiting = [];
const WAIT_MAX = 300;
export function resetShareCredit() { for (const k of Object.keys(credit)) delete credit[k]; waiting.length = 0; }
export function applyShares(posts, share = loadShare()) {
  const art = Object.entries(share.artists), tg = Object.entries(share.tags);
  if (!posts || !posts.length || (!art.length && !tg.length)) return posts;
  const n = posts.length;
  const pctOf = {};
  // Adored authors are never capped (see adored.js)
  const adoredNames = new Set(loadAdoredNames());
  for (const [k, pct] of art) if (!adoredNames.has(k)) pctOf['a:' + k] = pct;
  for (const [k, pct] of tg) pctOf['t:' + k] = pct;
  for (const id of Object.keys(pctOf)) credit[id] = Math.min(3, (credit[id] || 0) + (n * pctOf[id]) / 100);
  const candidates = [...waiting.splice(0), ...posts];
  const has = (str, k) => (` ${String(str || '').toLowerCase()} `).includes(` ${k} `);
  const keep = []; const later = [];
  for (const p of candidates) {
    const hits = [];
    for (const [k] of art) if (pctOf['a:' + k] !== undefined && has(p.tag_string_artist, k)) hits.push('a:' + k);
    for (const [k] of tg) if (has(p.tag_string, k)) hits.push('t:' + k);
    const ok = hits.every(id => (credit[id] || 0) >= 1);
    if (ok) { hits.forEach(id => { credit[id] -= 1; }); keep.push(p); } else later.push(p);
  }
  // Keep the batch from shrinking too much: fill it from the waiting posts when nothing else is left
  const want = Math.ceil(n / 2);
  const fill = keep.length >= want ? [] : later.splice(0, want - keep.length);
  waiting.push(...later.slice(0, WAIT_MAX));
  return [...keep, ...fill];
}
