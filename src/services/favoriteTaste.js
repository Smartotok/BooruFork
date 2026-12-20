// Taste read from the Danbooru account's favorites: the tags that come up
// most often across favorited posts become soft "liked" seeds.
import BooruService from './BooruService.js';
import StorageService from './StorageService.js';
import { resolveUserName } from './danbooruUser.js';

const KIND_BOOST = { artist: 1.5, character: 1.3, copyright: 1.2, general: 1 };
const split = value => (value || '').split(/\s+/).filter(Boolean);
export const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;

/** [{ tag, count }] most characteristic tags across favorited posts. */
export function extractFavoriteTags(posts, { avoid = [], limit = 30, minCount = 3 } = {}) {
  const skip = new Set(avoid);
  const counts = new Map();
  for (const post of posts || []) {
    const seen = new Set();
    for (const kind of Object.keys(KIND_BOOST)) {
      for (const tag of split(post && post[`tag_string_${kind}`])) {
        if (skip.has(tag) || seen.has(tag)) continue;
        seen.add(tag);
        const row = counts.get(tag) || { tag, count: 0, boost: KIND_BOOST[kind] };
        row.count++;
        counts.set(tag, row);
      }
    }
  }
  return [...counts.values()]
    .filter(row => row.count >= minCount)
    .sort((a, b) => b.count * b.boost - a.count * a.boost)
    .slice(0, limit)
    .map(({ tag, count }) => ({ tag, count }));
}

/**
 * Read the account's favorites and store the resulting tags in preferences.
 * Returns { ok, count, tags, reason }. Skips the network when synced recently
 * unless forced.
 */
export async function syncFavoriteTags({ force = false } = {}) {
  const preferences = (await StorageService.getPreferences()) || {};
  const last = preferences.favoriteTasteSyncedAt || 0;
  if (!force && Date.now() - last < SYNC_INTERVAL_MS && Array.isArray(preferences.favoriteTasteTags)) {
    return { ok: true, count: preferences.favoriteTasteTags.length, tags: preferences.favoriteTasteTags, cached: true };
  }
  const adapter = await BooruService.danbooru();
  if (!adapter) return { ok: false, reason: 'Danbooru не выбран среди источников.' };
  const name = await resolveUserName();
  if (!name) return { ok: false, reason: 'Не знаю имя аккаунта Danbooru. Укажите его в профиле Danbooru.' };
  let posts;
  try {
    posts = await adapter.apiJson('/posts.json', {
      tags: `ordfav:${name}`, limit: 100,
      only: 'id,tag_string_artist,tag_string_copyright,tag_string_character,tag_string_general',
    });
  } catch (error) {
    return { ok: false, reason: `Не удалось получить любимые арты: ${error.message || error}` };
  }
  if (!Array.isArray(posts) || posts.length === 0) {
    return { ok: false, reason: 'В любимых на Danbooru пока пусто (или они скрыты: войдите по API-ключу).' };
  }
  const avoid = Array.isArray(preferences.avoidedTags) ? preferences.avoidedTags : [];
  const tags = extractFavoriteTags(posts, { avoid }).map(row => row.tag);
  await StorageService.storePreferences({ favoriteTasteTags: tags, favoriteTasteSyncedAt: Date.now() });
  return { ok: true, count: posts.length, tags };
}
