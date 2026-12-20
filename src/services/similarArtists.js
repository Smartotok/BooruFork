// Favourite authors "and similar ones": the user's own list plus artists that
// Danbooru reports as related to them. The related list is cached in the
// preferences and rebuilt when the favourites change or after a week.
import BooruService from './BooruService.js';
import StorageService from './StorageService.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SOURCES = 8;
const PER_ARTIST = 6;
const MAX_SIMILAR = 30;

/** favourites first (twice as often), then similar ones in between. */
export function mergeAuthorPool(favorites, similar) {
  const fav = [...new Set((favorites || []).filter(Boolean))];
  const known = new Set(fav);
  const rest = [...new Set((similar || []).filter(name => name && !known.has(name)))];
  return fav.length ? [...fav, ...rest, ...fav] : [];
}

const withTimeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

export async function syncSimilarArtists(favorites) {
  const adapter = await BooruService.danbooru();
  if (!adapter || typeof adapter.relatedArtists !== 'function') return [];
  const lists = await Promise.allSettled(
    favorites.slice(0, MAX_SOURCES).map(name => withTimeout(adapter.relatedArtists(name, PER_ARTIST), 5000))
  );
  const names = [];
  // Round-robin so every favourite contributes
  const ok = lists.filter(r => r.status === 'fulfilled').map(r => r.value);
  for (let i = 0; i < PER_ARTIST; i++) for (const list of ok) if (list[i]) names.push(list[i]);
  const known = new Set(favorites);
  const similar = [...new Set(names)].filter(name => !known.has(name)).slice(0, MAX_SIMILAR);
  await StorageService.storePreferences({
    similarArtists: similar, similarArtistsSig: favorites.join(','), similarArtistsAt: Date.now(),
  });
  return similar;
}

/** The artists to draw from: { favorites, similar, pool }. Empty without favourites. */
export async function getAuthorPool({ refresh = true } = {}) {
  const preferences = (await StorageService.getPreferences()) || {};
  const favorites = Array.isArray(preferences.favoriteArtists) ? preferences.favoriteArtists : [];
  if (!favorites.length) return { favorites: [], similar: [], pool: [] };
  let similar = Array.isArray(preferences.similarArtists) ? preferences.similarArtists : [];
  const stale = preferences.similarArtistsSig !== favorites.join(',') || Date.now() - (preferences.similarArtistsAt || 0) > WEEK_MS;
  if (refresh && stale) {
    try { similar = await syncSimilarArtists(favorites); } catch { /* keep what was saved */ }
  } else if (stale) {
    similar = [];
  }
  return { favorites, similar, pool: mergeAuthorPool(favorites, similar) };
}
