// Offline cache: viewed images are kept in the Cache API together with the
// post data; with no connection the feed serves them with blob: URLs.
import { getActiveProfile } from './ProfileService.js';

export const MAX_CACHED = 150;
const cacheName = () => { let id = 'default'; try { id = getActiveProfile().id; } catch { /* ignore */ } return `boorufork-offline:${id}`; };
const metaUrl = key => `https://offline.local/post/${encodeURIComponent(key)}`;
const mediaUrl = key => `https://offline.local/media/${encodeURIComponent(key)}`;
const keyOf = post => `${post.source}|${post.id}`;
const hasCaches = () => typeof caches !== 'undefined';

export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** Pure: drop the oldest entries beyond the limit. Entries are { key, at }. */
export const CACHE_LIMITS = [50, 150, 300, 600];
export function cacheLimit() {
  try { const n = Number(localStorage.getItem('booru-offline-max')); return CACHE_LIMITS.includes(n) ? n : MAX_CACHED; } catch { return MAX_CACHED; }
}
export function setCacheLimit(n) { try { localStorage.setItem('booru-offline-max', String(n)); } catch { /* ignore */ } }

export function overflowKeys(entries, max = cacheLimit()) {
  const sorted = [...entries].sort((a, b) => b.at - a.at);
  return sorted.slice(max).map(e => e.key);
}

const imageUrlOf = post => post.sample_url || post.large_file_url || post.file_url || post.preview_file_url || '';
const isImage = post => /^(jpe?g|png|webp|avif|bmp)$/i.test(String(post.file_ext || '')) || (!post.file_ext && !!post.preview_file_url);

export async function cachePost(post, { force = false } = {}) {
  if (!hasCaches() || !post || !post.id || isOffline() || !isImage(post)) return false;
  const url = imageUrlOf(post);
  if (!url) return false;
  try {
    const cache = await caches.open(cacheName());
    const key = keyOf(post);
    if (await cache.match(metaUrl(key))) return true;
    const res = await fetch(url);
    if (!res.ok) return false;
    await cache.put(mediaUrl(key), res);
    await cache.put(metaUrl(key), new Response(JSON.stringify({ post, at: Date.now() }), { headers: { 'content-type': 'application/json' } }));
    const metas = [];
    for (const req of await cache.keys()) {
      if (!req.url.includes('/post/')) continue;
      const r = await cache.match(req);
      try { const d = await r.json(); metas.push({ key: keyOf(d.post), at: d.at }); } catch { /* skip */ }
    }
    for (const k of overflowKeys(metas)) { await cache.delete(metaUrl(k)); await cache.delete(mediaUrl(k)); }
    return true;
  } catch { return false; }
}

/** Cached posts with local picture URLs, newest first. */
export async function loadOfflinePosts() {
  if (!hasCaches()) return [];
  try {
    const cache = await caches.open(cacheName());
    const out = [];
    for (const req of await cache.keys()) {
      if (!req.url.includes('/post/')) continue;
      const d = await (await cache.match(req)).json();
      const media = await cache.match(mediaUrl(keyOf(d.post)));
      if (!media) continue;
      const blobUrl = URL.createObjectURL(await media.blob());
      out.push({ at: d.at, post: { ...d.post, sample_url: blobUrl, large_file_url: blobUrl, file_url: blobUrl, preview_file_url: blobUrl, offline: true } });
    }
    return out.sort((a, b) => b.at - a.at).map(e => e.post);
  } catch { return []; }
}

/** Saves the next few arts one after another, so offline mode has something to show. */
let prefetchChain = Promise.resolve();
export function prefetchPosts(posts) {
  for (const post of posts || []) prefetchChain = prefetchChain.then(() => cachePost(post)).catch(() => {});
}

export async function isPostCached(post) {
  if (!hasCaches() || !post) return false;
  try { return !!(await (await caches.open(cacheName())).match(metaUrl(keyOf(post)))); } catch { return false; }
}

/** Pure: posts that carry every typed tag (space separated), or all of them for an empty filter. */
export function filterByTags(posts, text) {
  const wanted = String(text || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!wanted.length) return posts;
  return posts.filter(p => {
    const tags = new Set(String(p.tag_string || '').split(' '));
    return wanted.every(t => tags.has(t));
  });
}

export async function clearOfflineCache() {
  if (!hasCaches()) return;
  try { await caches.delete(cacheName()); } catch { /* ignore */ }
}

/** Warm the browser's own image cache for the next arts so a swipe shows them at once. */
const warmed = new Set();
export function warmImages(posts) {
  if (typeof Image === 'undefined') return;
  for (const post of posts || []) {
    const url = imageUrlOf(post);
    if (!url || warmed.has(url) || /\.(mp4|webm)(\?|$)/i.test(url)) continue;
    warmed.add(url);
    if (warmed.size > 200) warmed.clear();
    try { const im = new Image(); im.decoding = 'async'; im.src = url; } catch { /* optional */ }
  }
}
