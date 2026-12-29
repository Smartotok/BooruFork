// Dislike reasons turn into a cap on an author: «похоже на другое» keeps about 20% of their arts in the feed,
// «не мой стиль» about 5%. The choice per art is fixed by its id, so the feed does not flicker on refresh.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-author-caps');
const CAP_FOR_REASON = { 'other-style': 20, 'not-my-style': 5 };

export function loadAuthorCaps() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}

/** Remembers the cap for an author. If they already have a stricter cap, that one stays. */
export function capAuthorForReason(artist, reason) {
  const name = String(artist || '').trim();
  const pct = CAP_FOR_REASON[reason];
  if (!name || !pct) return;
  const caps = loadAuthorCaps();
  caps[name] = Math.min(pct, caps[name] ?? 100);
  try { localStorage.setItem(KEY(), JSON.stringify(caps)); } catch { /* ignore */ }
}

export function clearAuthorCaps() {
  try { localStorage.removeItem(KEY()); } catch { /* ignore */ }
}

const artistOf = post => String((post && post.tag_string_artist) || '').trim().split(/\s+/)[0] || '';

/** Keeps the post if its author has no cap, or the post's id falls inside the cap's share. */
export function passesAuthorCaps(post, caps) {
  const pct = caps[artistOf(post)];
  if (pct == null) return true;
  const n = Math.abs(Number(post.id) || 0);
  return (n * 2654435761) % 100 < pct;
}
