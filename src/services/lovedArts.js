// Arts the user told the AI they love. The AI remembers the art itself (its
// look, author, a few tags), not just tags, and sees this list in every request.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-ai-loved');
export const MAX_LOVED = 40;

export const lovedKey = post => `${post.source || ''}|${post.id}`;

export function loadLoved() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY()) || '[]');
    return Array.isArray(list) ? list.filter(x => x && x.id != null).slice(-MAX_LOVED) : [];
  } catch { return []; }
}

function save(list) { try { localStorage.setItem(KEY(), JSON.stringify(list.slice(-MAX_LOVED))); } catch { /* ignore */ } }

/** Remembers the art (once). Returns true when it was new. */
export function addLoved(post, note = '') {
  if (!post || post.id == null) return false;
  const list = loadLoved();
  const key = lovedKey(post);
  if (list.some(x => x.key === key)) return false;
  const tags = String(post.tag_string_general || post.tag_string || '').split(' ').filter(Boolean).slice(0, 14).join(' ');
  list.push({
    key, id: post.id, source: post.source || '', thumb: post.preview_file_url || post.sample_url || '',
    // Original quality for the big view (older entries only have the thumb)
    full: post.large_file_url || post.file_url || post.sample_url || '',
    artist: String(post.tag_string_artist || '').split(' ')[0] || '', character: String(post.tag_string_character || '').split(' ').slice(0, 2).join(' '),
    tags, note: String(note || '').slice(0, 120), at: Date.now(),
  });
  save(list);
  return true;
}

export function removeLoved(key) { save(loadLoved().filter(x => x.key !== key)); }

/** Sets the picture links of one saved art (used when its original is fetched again). */
export function updateLovedLinks(key, patch) {
  save(loadLoved().map(x => (x.key === key ? { ...x, ...patch } : x)));
}

// Copy kept by «удали все запомненные» so the AI (or the user) can bring them back.
const BACKUP_KEY = () => profileKey('booru-ai-loved-backup');
export function clearLovedWithBackup() {
  const list = loadLoved();
  if (!list.length) return 0;
  try { localStorage.setItem(BACKUP_KEY(), JSON.stringify(list)); } catch { /* ignore */ }
  save([]);
  return list.length;
}
/** Puts the backed-up arts back (no duplicates). Returns how many came back. */
export function restoreLovedFromBackup() {
  let backup = [];
  try { backup = JSON.parse(localStorage.getItem(BACKUP_KEY()) || '[]'); } catch { backup = []; }
  if (!Array.isArray(backup) || !backup.length) return 0;
  const list = loadLoved();
  const have = new Set(list.map(x => x.key));
  const back = backup.filter(x => x && x.key && !have.has(x.key));
  save([...list, ...back]);
  return back.length;
}

/** Text for the AI: the most recent loved arts, one line each. */
export function describeLoved(list = loadLoved(), max = 12) {
  return list.slice(-max).map(x => `- #${x.id}${x.artist ? ` от ${x.artist}` : ''}${x.character ? `, персонажи: ${x.character}` : ''}${x.tags ? `, теги: ${x.tags}` : ''}${x.note ? ` («${x.note}»)` : ''}`).join('\n');
}
