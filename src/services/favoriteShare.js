// Favorite authors and tags with the largest share (in percent) they may take in the feed.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-favorite-share');
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '_');

export function loadShare() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; return { artists: o.artists || {}, tags: o.tags || {} }; } catch { return { artists: {}, tags: {} }; }
}
export function saveShare(share) { try { localStorage.setItem(KEY(), JSON.stringify(share)); } catch { /* ignore */ } }
// Signed weight per favourite, -100..+100: negative shows less of it (-100 ≈ 1 art in 100), positive puts it first in each batch.
const KEYW = () => profileKey('booru-favorite-weight');
export function loadWeight() {
  try { const o = JSON.parse(localStorage.getItem(KEYW()) || '{}') || {}; return { artists: o.artists || {}, tags: o.tags || {} }; } catch { return { artists: {}, tags: {} }; }
}
export function setWeight(kind, name, v) {
  const w = loadWeight(); const k = norm(name); if (!k) return w;
  const n = Math.max(-100, Math.min(100, Math.round(Number(v) || 0)));
  if (n === 0) delete w[kind][k]; else w[kind][k] = n;
  try { localStorage.setItem(KEYW(), JSON.stringify(w)); } catch { /* ignore */ }
  return w;
}
export function weightCapPct(v) { return 100 * Math.pow(0.01, Math.abs(v) / 100); }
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
  const wt = loadWeight();
  const capArt = { ...share.artists }, capTg = { ...share.tags };
  for (const [k, w] of Object.entries(wt.artists)) if (w < 0) capArt[k] = Math.min(capArt[k] ?? 100, weightCapPct(w));
  for (const [k, w] of Object.entries(wt.tags)) if (w < 0) capTg[k] = Math.min(capTg[k] ?? 100, weightCapPct(w));
  const art = Object.entries(capArt), tg = Object.entries(capTg);
  const boosted = Object.values(wt.artists).some(w => w > 0) || Object.values(wt.tags).some(w => w > 0);
  if (!posts || !posts.length || (!art.length && !tg.length && !boosted)) return posts;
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
  // Boosted favourites (positive weight) go first in the batch
  const boostScore = p => {
    const has0 = (str, k) => (` ${String(str || '').toLowerCase()} `).includes(` ${k} `);
    let s = 0;
    for (const [k, w] of Object.entries(wt.artists)) if (w > 0 && has0(p.tag_string_artist, k)) s = Math.max(s, w);
    for (const [k, w] of Object.entries(wt.tags)) if (w > 0 && has0(p.tag_string, k)) s = Math.max(s, w);
    return s;
  };
  // The dominant boosted favourite of a post: one post per favourite can start the batch
  const boostKeyOf = p => {
    const has0 = (str, k) => (` ${String(str || '').toLowerCase()} `).includes(` ${k} `);
    let best = ''; let bestW = 0;
    for (const [k, w] of Object.entries(wt.artists)) if (w > 0 && has0(p.tag_string_artist, k) && w > bestW) { best = 'a:' + k; bestW = w; }
    for (const [k, w] of Object.entries(wt.tags)) if (w > 0 && has0(p.tag_string, k) && w > bestW) { best = 't:' + k; bestW = w; }
    return best;
  };
  if (boosted) {
    // Boosted favourites go first, but only one per favourite: the rest of that favourite's posts keep their place
    const ranked = keep.map((p, i) => ({ p, i, s: boostScore(p) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i);
    const seen = new Set();
    const firsts = [];
    for (const x of ranked) { const k = boostKeyOf(x.p); if (seen.has(k)) continue; seen.add(k); firsts.push(x.p); }
    const firstSet = new Set(firsts);
    keep.splice(0, keep.length, ...firsts, ...keep.filter(p => !firstSet.has(p)));
  }
  return [...keep, ...fill];
}
