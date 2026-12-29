// Keeps one author from appearing twice in a row in the feed, when the batch allows it.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-feed-spread');
export function spreadOn() { try { return localStorage.getItem(KEY()) === '1'; } catch { return false; } }
export function setSpread(on) { try { localStorage.setItem(KEY(), on ? '1' : '0'); } catch { /* ignore */ } }

const artistOf = p => String((p && p.tag_string_artist) || '').trim();

/** Reorders posts so the same artist is not next to itself when another artist is available. Order of the rest is kept. */
export function spreadAuthors(posts) {
  const rest = [...posts];
  const out = [];
  let last = null;
  while (rest.length) {
    let idx = rest.findIndex(p => !artistOf(p) || artistOf(p) !== last);
    if (idx < 0) idx = 0;
    const [pick] = rest.splice(idx, 1);
    out.push(pick);
    last = artistOf(pick) || null;
  }
  return out;
}
