// Journal of changes to the taste lists (liked / boosted / disliked / favorite
// authors): what changed, when and who changed it (menu, AI, settings), with a
// one-tap revert. Kept in localStorage per profile, newest first, last 300.
import { getActiveProfile } from './ProfileService.js';

export const LIST_LABELS = {
  likedTags: 'Нравится',
  boostedTags: 'Очень нравится',
  dislikedTags: 'Не нравится',
  favoriteArtists: 'Любимые авторы',
};
export const LOGGED_LISTS = Object.keys(LIST_LABELS);
const MAX_ENTRIES = 300;

let nextSource = '';
/** Names who makes the next preference change ("ИИ", "меню тега"…). */
export function setChangeSource(label) { nextSource = label || ''; }

const storageKey = () => {
  let id = 'default';
  try { id = getActiveProfile().id; } catch { /* registry not ready */ }
  return `booru-change-log:${id}`;
};

export function readLog() {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey()) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

function writeLog(list) {
  try { localStorage.setItem(storageKey(), JSON.stringify(list.slice(0, MAX_ENTRIES))); } catch { /* storage full or off */ }
}

const arr = v => (Array.isArray(v) ? v : []);

/** Entries describing how the lists went from `before` to `after`. */
export function diffLists(before, after, source = '', now = Date.now()) {
  const out = [];
  for (const list of LOGGED_LISTS) {
    if (!after || after[list] === undefined) continue; // not part of this write
    const a = new Set(arr(before && before[list]));
    const b = new Set(arr(after[list]));
    for (const tag of b) if (!a.has(tag)) out.push({ t: now, list, tag, op: 'add', src: source });
    for (const tag of a) if (!b.has(tag)) out.push({ t: now, list, tag, op: 'remove', src: source });
  }
  return out;
}

/** Called by storePreferences with the old and the incoming values. */
export function recordPrefsChange(before, after) {
  const source = nextSource || 'в настройках';
  nextSource = '';
  const entries = diffLists(before, after, source);
  if (entries.length) writeLog([...entries.reverse(), ...readLog()]);
  return entries.length;
}

/** The list value after undoing one entry, or null if nothing to do. */
export function revertedList(prefs, entry) {
  const cur = arr(prefs && prefs[entry.list]);
  if (entry.op === 'add') return cur.includes(entry.tag) ? cur.filter(t => t !== entry.tag) : null;
  return cur.includes(entry.tag) ? null : [...cur, entry.tag];
}

export function markReverted(entry) {
  const list = readLog();
  const at = list.findIndex(e => e.t === entry.t && e.list === entry.list && e.tag === entry.tag && e.op === entry.op);
  if (at >= 0) { list[at] = { ...list[at], reverted: true }; writeLog(list); }
}

export function describeEntry(e) {
  const verb = e.op === 'add' ? 'добавлен в' : 'убран из';
  return `«${String(e.tag).replace(/_/g, ' ')}» ${verb} «${LIST_LABELS[e.list] || e.list}»`;
}

/** Entries made by the AI since `since` that are not reverted yet. */
export function aiEntriesSince(log, since) {
  return (log || []).filter(e => e.src === 'ИИ' && !e.reverted && e.t >= since);
}

/** The lists after undoing all `entries` (newest first), or null when nothing changes. */
export function revertedAll(prefs, entries) {
  const cur = {};
  let changed = false;
  for (const e of entries) {
    const next = revertedList({ ...prefs, ...cur }, e);
    if (next) { cur[e.list] = next; changed = true; }
  }
  if (changed && cur.likedTags) cur.boostedTags = (prefs.boostedTags || []).filter(t => cur.likedTags.includes(t));
  return changed ? cur : null;
}
