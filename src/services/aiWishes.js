// Wishes the user states in the AI chat ("больше солнца"). Each one is turned into booru tags once
// (describeToQueries) and then feeds the AI feed alternately with the AI's own queries.
import { profileKey } from './profileKey.js';
import { describeToQueries } from './aiTaste.js';
import { likedTasteTags } from './likedTaste.js';
import { loadLoved } from './lovedArts.js';
import { logAi } from './aiJournal.js';

const KEY = () => profileKey('booru-ai-wishes');
export const MAX_WISHES = 12;
const clean = t => String(t || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

export function loadWishes() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY()) || '[]');
    return Array.isArray(list) ? list.filter(w => w && typeof w.text === 'string' && typeof w.tags === 'string') : [];
  } catch { return []; }
}

function saveWishes(list) {
  try { localStorage.setItem(KEY(), JSON.stringify(list.slice(-MAX_WISHES))); } catch { /* ignore */ }
}

/** Adds a wish and turns it into tags. Returns { ok, tags } or { ok: false, error }. */
export async function addWish(raw) {
  const text = clean(raw);
  if (!text) return { ok: false, error: 'пустое пожелание' };
  const list = loadWishes();
  if (list.some(w => w.text.toLowerCase() === text.toLowerCase())) return { ok: true, tags: '' };
  const r = await describeToQueries(text);
  if (!r.ok || !r.queries || !r.queries.length) return { ok: false, error: (r && r.error) || 'ИИ не смог подобрать теги' };
  const tags = String(r.queries[0]).trim();
  saveWishes([...list, { text, tags }]);
  logAi('пожелание', `${text} → ${tags}`);
  return { ok: true, tags };
}

export function removeWish(raw) {
  const text = clean(raw).toLowerCase();
  const before = loadWishes();
  saveWishes(before.filter(w => w.text.toLowerCase() !== text));
  if (before.some(w => w.text.toLowerCase() === text)) logAi('пожелание убрано', text);
}

/** Queries for the AI feed: wishes and the AI's taste tags, alternated with its own queries. */
export function aiFeedPool(aiQueries = []) {
  const t = likedTasteTags();
  const taste = [];
  for (let i = 0; i < t.length; i += 2) taste.push(t.slice(i, i + 2).join(' '));
  // Remembered arts: their tags, two at a time, so the feed looks for arts like them
  const remembered = [];
  for (const x of loadLoved().slice(-12)) {
    const tags = String(x.tags || '').split(/\s+/).filter(Boolean);
    for (let i = 0; i < tags.length && i < 6; i += 2) remembered.push(tags.slice(i, i + 2).join(' '));
  }
  const mine = [...loadWishes().map(w => w.tags), ...taste, ...remembered.slice(0, 6)];
  const out = [];
  const n = Math.max(mine.length, aiQueries.length);
  for (let i = 0; i < n; i++) {
    if (i < mine.length) out.push(mine[i]);
    if (i < aiQueries.length) out.push(aiQueries[i]);
  }
  return [...new Set(out.filter(Boolean))];
}
