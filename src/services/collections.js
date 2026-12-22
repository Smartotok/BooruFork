// "Мои коллекции": folders of saved arts (memes, wallpapers, "later"…).
// They live in the profile's preferences, so exports and the daily backup
// carry them. Pure helpers take and return the list; the load/save pair talks
// to storage.
import StorageService from './StorageService.js';
import { postKey } from './postKey.js';

export const MAX_POSTS_PER_COLLECTION = 500;
export const MAX_COLLECTIONS = 30;

export const newCollectionId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function withCreated(list, name, icon = '📁', id = newCollectionId()) {
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean || list.length >= MAX_COLLECTIONS) return list;
  return [...list, { id, name: clean, icon, createdAt: Date.now(), posts: [] }];
}

export const withoutCollection = (list, id) => list.filter(c => c.id !== id);

export const renamed = (list, id, name) => list.map(c => (c.id === id ? { ...c, name: String(name || c.name).trim().slice(0, 30) || c.name } : c));

export const hasPost = (collection, post) => !!collection && collection.posts.some(p => postKey(p) === postKey(post));

/** Adds the post when absent, removes it when present. Newest first. */
export function withToggled(list, id, post) {
  return list.map(c => {
    if (c.id !== id) return c;
    if (hasPost(c, post)) return { ...c, posts: c.posts.filter(p => postKey(p) !== postKey(post)) };
    return { ...c, posts: [post, ...c.posts].slice(0, MAX_POSTS_PER_COLLECTION) };
  });
}

export async function loadCollections() {
  const prefs = (await StorageService.getPreferences()) || {};
  return Array.isArray(prefs.collections) ? prefs.collections : [];
}

export async function saveCollections(list) {
  await StorageService.storePreferences({ collections: list });
}

export const WATCH_LATER_ID = 'later';

/** Pure: the list with the post added to the "Посмотреть позже" collection (created on demand). */
export function withWatchLater(list, post) {
  let next = list;
  if (!next.some(c => c.id === WATCH_LATER_ID)) {
    next = [{ id: WATCH_LATER_ID, name: 'Посмотреть позже', icon: '⏳', createdAt: Date.now(), posts: [] }, ...next];
  }
  const target = next.find(c => c.id === WATCH_LATER_ID);
  return hasPost(target, post) ? next : withToggled(next, WATCH_LATER_ID, post);
}

export async function addToWatchLater(post) {
  await saveCollections(withWatchLater(await loadCollections(), post));
}
