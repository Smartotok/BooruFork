// Which authors and tags are "favorites", for the small star shown next to them.
import { ref } from 'vue';
import StorageService from './StorageService.js';
import { loadShare } from './favoriteShare.js';

const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '_');
/** Bumps whenever the favorites change, so computed props re-run. */
export const favVersion = ref(0);
let artists = new Set(); let tags = new Set(); let at = 0;

export async function refreshFavMarks(force = false) {
  if (!force && Date.now() - at < 20000) return;
  at = Date.now();
  try {
    const p = (await StorageService.getPreferences()) || {};
    const share = loadShare();
    artists = new Set([...(p.favoriteArtists || []), ...Object.keys(share.artists || {})].map(norm));
    tags = new Set([...(p.likedTags || []), ...(p.favoriteTags || []), ...(p.boostedTags || []), ...Object.keys(share.tags || {})].map(norm));
  } catch { /* stars are optional */ }
}
export const isFavArtist = name => { void favVersion.value; return artists.has(norm(name)); };
export const isFavTag = tag => { void favVersion.value; return tags.has(norm(tag)); };
/** True when any of the space-separated tags is a favorite. */
export const anyFavTag = tagString => String(tagString || '').split(/\s+/).filter(Boolean).some(isFavTag);

if (typeof window !== 'undefined') {
  window.addEventListener('boorufork-favs', () => { refreshFavMarks(true).then(() => { favVersion.value++; }); });
}
