// Optional: show the highest-scored arts first inside each feed batch.
const KEY = 'booru-score-first';
export function scoreFirst() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setScoreFirst(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ } }
// Media-type tag rules: per kind (image | gif | video) either hide the kind,
// or show it only when the art has at most N tags. Saved per profile.
import { profileKey } from './profileKey.js';
import { mediaKind } from './mediaKinds.js';
import { loadAdored, isAdoredPost } from './adored.js';
const MEDIA_KEY = () => profileKey('booru-media-tag-rules');
export function loadMediaTagRules() {
  try {
    const raw = JSON.parse(localStorage.getItem(MEDIA_KEY()) || '{}');
    const out = {};
    for (const k of ['image', 'gif', 'video']) {
      const r = raw && raw[k];
      if (!r || !['hide', 'max'].includes(r.mode)) continue;
      out[k] = { mode: r.mode, n: Math.max(0, Math.min(500, Math.floor(Number(r.n) || 0))) };
    }
    return out;
  } catch { return {}; }
}
export function saveMediaTagRules(rules) {
  try { localStorage.setItem(MEDIA_KEY(), JSON.stringify(rules || {})); } catch { /* ignore */ }
}
export function passesMediaTagRules(post, rules) {
  const rule = rules && rules[mediaKind(post)];
  if (!rule) return true;
  if (rule.mode === 'hide') return false;
  const tags = String((post && post.tag_string) || '').split(/\s+/).filter(Boolean).length;
  return tags <= rule.n;
}
export function sortByScore(list) {
  if (!Array.isArray(list)) return list;
  const rules = loadScoreRules();
  const mediaRules = loadMediaTagRules();
  let kept = rules.length ? list.filter(p => passesScoreRules(p, rules)) : list;
  if (Object.keys(mediaRules).length) kept = kept.filter(p => passesMediaTagRules(p, mediaRules));
  kept = applyGifShare(kept);
  // Adored authors and tags go first in the batch
  const adored = loadAdored();
  if (adored.artists.length || adored.tags.length) {
    const top = kept.filter(p => isAdoredPost(p, adored)); const rest = kept.filter(p => !isAdoredPost(p, adored));
    kept = [...top, ...rest];
  }
  if (!scoreFirst()) return kept;
  return [...kept].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
}

// Per author / character / tag minimum score. Stored on this phone:
// [{ kind: 'artist' | 'character' | 'general', name: 'tag_name', min: 20 }]
const RULES_KEY = 'booru-score-rules';
export function loadScoreRules() {
  try { const v = JSON.parse(localStorage.getItem(RULES_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveScoreRules(rules) {
  try { localStorage.setItem(RULES_KEY, JSON.stringify(rules)); } catch { /* ignore */ }
}
const FIELD = { artist: 'tag_string_artist', character: 'tag_string_character', general: 'tag_string_general' };
export function passesScoreRules(post, rules = loadScoreRules()) {
  if (!rules.length) return true;
  const score = Number(post.score) || 0;
  for (const r of rules) {
    const str = String(post[FIELD[r.kind]] || '').split(/\s+/);
    if (str.includes(String(r.name).trim().replace(/\s+/g, '_')) && score < (Number(r.min) || 0)) return false;
  }
  return true;
}

// Share of GIFs in each batch (profile setting, 100 = no limit). Extra GIFs wait for the next batch.
const GIF_SHARE = () => profileKey('booru-gif-share');
export function loadGifShare() { try { const v = Number(localStorage.getItem(GIF_SHARE())); return v > 0 && v < 100 ? v : 100; } catch { return 100; } }
export function saveGifShare(pct) { try { const v = Math.max(1, Math.min(100, Math.round(Number(pct) || 100))); localStorage.setItem(GIF_SHARE(), String(v)); } catch { /* ignore */ } }
let gifCredit = 0; const gifWaiting = [];
export function applyGifShare(list) {
  const pct = loadGifShare();
  if (pct >= 100) { if (gifWaiting.length) gifWaiting.length = 0; return list; }
  const n = list.length;
  gifCredit = Math.min(3, gifCredit + (n * pct) / 100);
  const all = [...gifWaiting.splice(0), ...list];
  const keep = []; const later = [];
  for (const p of all) {
    if (mediaKind(p) !== 'gif') { keep.push(p); continue; }
    if (gifCredit >= 1) { gifCredit -= 1; keep.push(p); } else later.push(p);
  }
  gifWaiting.push(...later.slice(0, 200));
  return keep;
}
