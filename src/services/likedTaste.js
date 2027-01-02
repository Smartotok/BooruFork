// Background taste note from likes (mild) and favorites (strong).
// Runs after every 3 new liked/favorited arts, sends at most 8 unique arts as text,
// and stores a short conclusion that the RP prompt reads instead of the arts themselves.
import { profileKey } from './profileKey.js';
import StorageService from './StorageService.js';
import { postKey } from './postKey.js';
import { callAi } from './aiAssistant.js';
import { readAiConfig } from './aiTaste.js';
import { loadLikes } from './rpExtras.js';

const STATE_KEY = () => profileKey('booru-ai-liked-taste');
export const LIKED_STEP = 3;
export const LIKED_BATCH = 8;
let running = false;

export function readLikedTaste() {
  try { return { text: '', count: 0, at: 0, ...JSON.parse(localStorage.getItem(STATE_KEY()) || '{}') }; } catch { return { text: '', count: 0, at: 0 }; }
}

/** The stored conclusion for the RP prompt ('' if none yet). */
export function likedTasteText() {
  return readLikedTaste().text || '';
}

/** Clears the taste note (the user confirms first, in the chat). */
export function clearLikedTaste() {
  try { localStorage.removeItem(STATE_KEY()); } catch { /* storage off */ }
}

/** Booru tags the AI picked for the user's taste ([] if none). */
export function likedTasteTags() {
  return readLikedTaste().tags || [];
}

const SYSTEM = `Ты анализируешь вкус пользователя по списку артов. Арты с пометкой «ИЗБРАННОЕ» — сильная симпатия, «лайк» — лёгкая. Напиши короткий вывод (до 500 знаков) на русском: какие персонажи, сеттинги, настроение, поза, одежда, стиль нравятся. Без списков, без обращения к пользователю, только суть. В самом конце отдельной строкой напиши «Теги: ...» — 3–5 booru-тегов на латинице через пробел, по которым в ленте искать такие арты. Строки [ПРИЧИНА] — слова пользователя, почему ему понравился арт: учитывай их наравне с артами. Строки [ПРОЛИСТАНО БЫСТРО] — арты, которые пользователь пролистал за пару секунд: это не его вкус, учти в выводе, чего избегать.`;

export async function maybeAnalyzeLiked() {
  if (running) return;
  const cfg = readAiConfig();
  if (!cfg.key) return;
  const likes = (await StorageService.getInteractions('like').catch(() => [])) || [];
  const favs = (await StorageService.getInteractions('favorite').catch(() => [])) || [];
  const byKey = new Map();
  const pick = (arr, fav) => [...arr].filter(i => i && i.value > 0 && i.metadata && i.metadata.post)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .forEach(i => {
      const k = postKey(i.metadata.post);
      const prev = byKey.get(k);
      if (!prev) byKey.set(k, { post: i.metadata.post, fav, ts: i.timestamp || 0 });
      else if (fav && !prev.fav) { prev.fav = true; }
    });
  pick(favs, true);
  pick(likes, false);
  const all = [...byKey.values()];
  const state = readLikedTaste();
  if (all.length === 0 || Math.abs(all.length - state.count) < LIKED_STEP) return;

  // Favorites first, then newest likes; a post in both lists counts once (as favorite)
  const batch = [...all.filter(x => x.fav).sort((a, b) => b.ts - a.ts), ...all.filter(x => !x.fav).sort((a, b) => b.ts - a.ts)].slice(0, LIKED_BATCH);
  const fmt = x => `- ${x.fav ? '[ИЗБРАННОЕ] ' : '[лайк] '}${[x.post.tag_string_artist && `автор ${x.post.tag_string_artist}`, x.post.tag_string_character, (x.post.tag_string_general || x.post.tag_string || '').split(' ').slice(0, 25).join(' ')].filter(Boolean).join('; ')}`;
  // Quick skips (dwell under the skip threshold) are a negative signal for the note
  const skipped = ((await StorageService.getInteractions('timeSpent').catch(() => [])) || [])
    .filter(i => i && i.metadata && i.metadata.post && typeof i.value === 'number' && i.value >= 0 && i.value <= 0.1)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 6);
  const skipLines = skipped.map(i => `- [ПРОЛИСТАНО БЫСТРО] ${[i.metadata.post.tag_string_artist && `автор ${i.metadata.post.tag_string_artist}`, i.metadata.post.tag_string_character, (i.metadata.post.tag_string_general || i.metadata.post.tag_string || '').split(' ').slice(0, 25).join(' ')].filter(Boolean).join('; ')}`);
  // Reasons the user wrote for likes/favorites ('понравилось: …') count as taste, not just the tags
  const reasonLines = loadLikes().filter(x => String(x.why || '').startsWith('понравилось')).slice(-20)
    .map(x => `- [ПРИЧИНА] ${String(x.why).replace(/^понравилось:\s*/, '').slice(0, 200)}`);
  running = true;
  try {
    const reply = await callAi(cfg, SYSTEM, [{ role: 'user', content: [...batch.map(fmt), ...reasonLines, ...skipLines].join('\n') }], '', 250);
    const raw = String(reply || '').trim();
    const m = raw.match(/^.*Теги:\s*(.+)$/im);
    const tags = m ? m[1].split(/[,\s]+/).map(t => t.trim().toLowerCase()).filter(t => /^[a-z0-9_()'.:-]+$/.test(t)).slice(0, 5) : [];
    const text = raw.replace(/^.*Теги:.*$/im, '').trim().slice(0, 600);
    if (text) localStorage.setItem(STATE_KEY(), JSON.stringify({ text, tags, count: all.length, at: Date.now() }));
  } finally { running = false; }
}
