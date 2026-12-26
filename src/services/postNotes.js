// Personal notes on arts, kept per profile on the device.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-post-notes');
export const noteKey = post => `${post.source || ''}|${post.id}`;
export function loadPostNotes() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
export const getPostNote = post => (post ? loadPostNotes()[noteKey(post)] || '' : '');
export function setPostNote(post, text) {
  const all = loadPostNotes();
  const t = String(text || '').trim().slice(0, 500);
  if (t) all[noteKey(post)] = t; else delete all[noteKey(post)];
  try { localStorage.setItem(KEY(), JSON.stringify(all)); } catch { /* ignore */ }
  return t;
}
