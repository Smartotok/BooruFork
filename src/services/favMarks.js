// Which authors and tags are "favorites", for the small star shown next to them.
import StorageService from './StorageService.js';
import { loadShare } from './favoriteShare.js';

const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '_');
let artists = new Set(); let tags = new Set(); let at = 0;

export async function refreshFavMarks(force = false) {
  if (!force && Date.now() - at < 20000) return;
  at = Date.now();
  try {
    const p = (await StorageService.getPreferences()) || {};
    const share = loadShare();
    artists = new Set([...(p.favoriteArtists || []), ...Object.keys(share.artists || {})].map(norm));
    tags = new Set([...(p.likedTags || []), ...(p.boostedTags || []), ...Object.keys(share.tags || {})].map(norm));
  } catch { /* stars are optional */ }
}
export const isFavArtist = name => artists.has(norm(name));
export const isFavTag = tag => tags.has(norm(tag));
/** True when any of the space-separated tags is a favorite. */
export const anyFavTag = tagString => String(tagString || '').split(/\s+/).filter(Boolean).some(isFavTag);
