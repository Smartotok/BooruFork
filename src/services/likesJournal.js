// "Журнал": one small file in Download/BooruRamen that says what the user
// liked, favorited, disliked and viewed. It is rewritten shortly after each
// action and stays on the phone when the app is deleted, so a reinstall can
// bring everything back ("Вернуть лайки из копии" reads this file too).
import StorageService from './StorageService';
import { hasNativeFiles, saveTextFileNative } from './nativeFiles.js';
import { getActiveProfile } from './ProfileService.js';

export const JOURNAL_NAME = 'Boorufork-journal.json';
export const JOURNAL_FORMAT = 'boorufork-journal';
const MAX_HISTORY = 600;
const DEBOUNCE_MS = 8000;

/** The few fields a list needs to show a post again. */
export function slimPost(post) {
  if (!post) return null;
  const keep = ['id', 'source', 'file_url', 'large_file_url', 'sample_file_url', 'sample_url', 'preview_file_url', 'file_ext', 'rating', 'width', 'height', 'image_width', 'image_height', 'md5', 'score', 'tag_string_artist', 'tag_string_character', 'tag_string_copyright', 'post_url', 'original_source', 'created_at', 'page_count'];
  const out = {};
  for (const k of keep) if (post[k] !== undefined && post[k] !== '') out[k] = post[k];
  out.tag_string = String(post.tag_string || '').split(' ').filter(Boolean).slice(0, 40).join(' ');
  return out;
}

/** Pure: builds the journal object from stored rows. */
export function buildJournal(interactions, viewed, profile = {}) {
  const marks = [];
  const seen = new Set();
  for (const row of interactions || []) {
    if (!row || !['like', 'dislike', 'favorite'].includes(row.type) || !(row.value > 0)) continue;
    const post = row.metadata && row.metadata.post;
    if (!post || post.id == null) continue;
    const key = `${row.type}|${post.source}|${post.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    marks.push({ type: row.type, at: row.timestamp || 0, post: slimPost(post) });
  }
  const history = Object.entries(viewed || {})
    .sort((a, b) => (b[1].lastViewed || 0) - (a[1].lastViewed || 0))
    .slice(0, MAX_HISTORY)
    .map(([key, v]) => ({ key, at: v.lastViewed || 0, post: slimPost(v.data) }))
    .filter(h => h.post);
  return {
    format: JOURNAL_FORMAT, version: 1, written: new Date().toISOString(),
    profile: { id: profile.id || '', name: profile.name || '' },
    note: 'Лайки, дизлайки, избранное и история из Boorufork. Откройте приложение: Профиль → «Вернуть лайки из копии» и выберите этот файл.',
    marks, history,
  };
}

/** Pure: interaction rows (as the app stores them) from a journal. */
export function rowsFromJournal(journal) {
  return (journal && Array.isArray(journal.marks) ? journal.marks : [])
    .filter(m => m && m.post && m.post.id != null)
    .map(m => ({ postId: m.post.id, type: m.type, value: 1, source: m.post.source || null, timestamp: m.at || Date.now(), metadata: { post: m.post, restored: true } }));
}

export async function writeJournal() {
  if (!hasNativeFiles()) return null;
  let profile = {};
  try { profile = getActiveProfile() || {}; } catch { /* default */ }
  const [rows, viewed] = await Promise.all([StorageService.getInteractions(['like', 'dislike', 'favorite']), StorageService.getViewedPosts()]);
  return saveTextFileNative(JOURNAL_NAME, JSON.stringify(buildJournal(rows, viewed, profile)));
}

let timer = null;
/** Called after every like/favorite/dislike or view: writes the file a few seconds later, once. */
export function scheduleJournal() {
  if (!hasNativeFiles()) return;
  clearTimeout(timer);
  timer = setTimeout(() => { writeJournal().catch(() => {}); }, DEBOUNCE_MS);
}

export function flushJournal() {
  if (!timer) return;
  clearTimeout(timer); timer = null;
  writeJournal().catch(() => {});
}
