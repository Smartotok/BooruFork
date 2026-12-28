// "Обожаю": a stronger kind of favourite, added by hand in the recommendation settings only.
// Adored authors and tags go first in each batch and are never held back by a share limit.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-adored');
const clean = v => String(v || '').trim().toLowerCase().replace(/\s+/g, '_').slice(0, 60);
export function loadAdored() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY()) || '{}') || {};
    return { artists: Array.isArray(o.artists) ? o.artists : [], tags: Array.isArray(o.tags) ? o.tags : [] };
  } catch { return { artists: [], tags: [] }; }
}
export function saveAdored(list) { try { localStorage.setItem(KEY(), JSON.stringify(list)); } catch { /* ignore */ } }
export function addAdored(kind, name) {
  const v = clean(name); if (!v) return loadAdored();
  const cur = loadAdored(); if (!cur[kind].includes(v)) cur[kind] = [...cur[kind], v];
  saveAdored(cur); return cur;
}
export function removeAdored(kind, name) {
  const cur = loadAdored(); cur[kind] = cur[kind].filter(x => x !== clean(name));
  saveAdored(cur); return cur;
}
/** True when the art is by an adored author or carries an adored tag. */
export function isAdoredPost(post, adored = loadAdored()) {
  const artist = ` ${String((post && post.tag_string_artist) || '').toLowerCase()} `;
  const tags = ` ${String((post && post.tag_string) || '').toLowerCase()} `;
  return adored.artists.some(a => artist.includes(` ${a} `)) || adored.tags.some(t => tags.includes(` ${t} `));
}
