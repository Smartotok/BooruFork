// A compact "already seen" list: just ids per source, e.g.
// {"https://danbooru.donmai.us":"36273638,37388383"}. It replaces the heavy
// view history for the question "was this art shown before?", so the history
// table itself can stay tiny. Kept per profile, and mirrored to a private
// app file on Android.
import { profileKey } from './profileKey.js';
import { readPrivateFile, writePrivateFile } from './nativeFiles.js';
import { getActiveProfile } from './ProfileService.js';

export const MAX_SEEN_PER_SOURCE = 20000;
const KEY = () => profileKey('booru-seen-ids');
const fileName = () => { let id = 'default'; try { id = getActiveProfile().id || 'default'; } catch { /* ignore */ } return `seen-${id}.txt`; };

let seen = null; // Map<source, Set<id string>>
let saveTimer = null;

export function serializeSeen(map) {
  const out = {};
  for (const [source, ids] of map) out[source] = [...ids].slice(-MAX_SEEN_PER_SOURCE).join(',');
  return JSON.stringify(out);
}

export function parseSeen(text) {
  const map = new Map();
  try {
    const data = JSON.parse(text || '{}');
    for (const [source, ids] of Object.entries(data || {})) {
      if (typeof ids === 'string') map.set(source, new Set(ids.split(',').filter(Boolean)));
    }
  } catch { /* start empty */ }
  return map;
}

function load() {
  if (seen) return seen;
  let text = '';
  try { text = localStorage.getItem(KEY()) || ''; } catch { /* ignore */ }
  if (!text) text = readPrivateFile(fileName()); // the file survives a reset of the web storage
  seen = parseSeen(text);
  return seen;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const text = serializeSeen(load());
    try { localStorage.setItem(KEY(), text); } catch { /* ignore */ }
    writePrivateFile(fileName(), text);
  }, 3000);
}

export function markSeen(source, id) {
  if (id === undefined || id === null) return;
  const map = load();
  const key = source || '';
  if (!map.has(key)) map.set(key, new Set());
  const set = map.get(key);
  const sid = String(id);
  if (set.has(sid)) return;
  set.add(sid);
  if (set.size > MAX_SEEN_PER_SOURCE) set.delete(set.values().next().value);
  scheduleSave();
}

/** Composite keys ("source|id", the form the feed uses) of every seen art. */
export function seenKeys() {
  const out = new Set();
  for (const [source, ids] of load()) for (const id of ids) out.add(source ? `${source}|${id}` : id);
  return out;
}

/** Seen arts of every profile on this phone (their lists live in localStorage). */
export function allProfilesSeenKeys() {
  const out = new Set();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('booru-seen-ids')) continue;
      for (const [source, ids] of parseSeen(localStorage.getItem(k))) for (const id of ids) out.add(source ? `${source}|${id}` : id);
    }
  } catch { /* ignore */ }
  for (const k of seenKeys()) out.add(k);
  return out;
}

export function clearSeen() {
  seen = new Map();
  try { localStorage.removeItem(KEY()); } catch { /* ignore */ }
  writePrivateFile(fileName(), '{}');
}
