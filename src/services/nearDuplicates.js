// Reposts and alternate versions: same artist, same characters, almost the same tags.
// Exact copies (same md5) are handled elsewhere; this catches the "v2", "edit", "no text" kind.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-skip-near-dupes');
export const nearDupesEnabled = () => { try { return localStorage.getItem(KEY()) !== 'off'; } catch { return true; } };
export const setNearDupes = on => { try { localStorage.setItem(KEY(), on ? 'on' : 'off'); } catch { /* ignore */ } };

const set = v => new Set(String(v || '').split(' ').filter(Boolean));
const NOISE = new Set(['alternate_version', 'revision', 'commentary', 'commentary_request', 'translated', 'highres', 'absurdres', 'tagme']);

function sig(post) {
  if (!post._nearSig) {
    const general = [...set(post.tag_string_general || post.tag_string)].filter(t => !NOISE.has(t));
    Object.defineProperty(post, '_nearSig', { enumerable: false, configurable: true, value: {
      artist: [...set(post.tag_string_artist)].sort().join(' '),
      character: [...set(post.tag_string_character)].sort().join(' '),
      general: new Set(general),
    } });
  }
  return post._nearSig;
}

export function isNearDuplicate(a, b) {
  if (!a || !b || a === b) return false;
  if (a.id === b.id && a.source === b.source) return false; // the same art, not a repost
  const x = sig(a), y = sig(b);
  if (!x.artist || x.artist !== y.artist) return false;
  if (x.character !== y.character) return false;
  if (x.general.size < 6 || y.general.size < 6) return false;
  let both = 0;
  for (const t of x.general) if (y.general.has(t)) both++;
  const union = x.general.size + y.general.size - both;
  return union > 0 && both / union >= 0.85;
}

/** Keeps the first of each near-identical group. `known` are posts already shown or kept. */
export function dropNearDuplicates(posts, known = []) {
  const kept = [];
  const byArtist = new Map();
  const add = p => { const k = sig(p).artist; if (!k) return; if (!byArtist.has(k)) byArtist.set(k, []); byArtist.get(k).push(p); };
  known.forEach(add);
  for (const p of posts) {
    const peers = byArtist.get(sig(p).artist) || [];
    if (peers.some(q => isNearDuplicate(p, q))) continue;
    add(p); kept.push(p);
  }
  return kept;
}
