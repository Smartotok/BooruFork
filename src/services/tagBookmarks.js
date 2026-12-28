// Bookmarked tags: one tap opens a search for them (kept per profile).
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-tag-bookmarks');
export function loadBookmarks() {
  try { const v = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveBookmarks(list) {
  try { localStorage.setItem(KEY(), JSON.stringify(list)); } catch { /* ignore */ }
}
