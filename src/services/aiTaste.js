// Full AI mode: the model LOOKS at your recent liked arts (small previews) and
// answers with what is actually in them, as booru search queries. Those queries
// then drive the feed and the "For you" page while the AI mode is on.
import { profileKey } from './profileKey.js';
import StorageService from './StorageService.js';
import { httpFetch } from './httpClient.js';
import { postKey } from './postKey.js';
import { callAi, loadNotes, describePost } from './aiAssistant.js';

const CFG_KEY = () => profileKey('booru-ai-config');
export const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const ANALYZE_COUNTS = [4, 6, 8];
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'zip', 'swf']);

export function readAiConfig() {
  try { return { provider: 'openai', key: '', model: '', url: '', ...JSON.parse(localStorage.getItem(CFG_KEY()) || '{}') }; } catch { return { provider: 'openai', key: '' }; }
}

export const previewUrl = post => (post && (post.sample_url || post.preview_file_url || post.large_file_url || post.file_url)) || '';
const isStill = post => !!previewUrl(post) && !VIDEO_EXT.has(String(post.file_ext || '').toLowerCase());

/** The newest distinct liked posts that are still images, at most `n`. */
export function pickForAnalysis(interactions, n = 6) {
  const out = [];
  const seen = new Set();
  const sorted = [...(interactions || [])].filter(i => i && i.value > 0 && i.metadata && i.metadata.post).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  for (const i of sorted) {
    const post = i.metadata.post;
    const key = postKey(post);
    if (seen.has(key) || !isStill(post)) continue;
    seen.add(key);
    out.push(post);
    if (out.length >= n) break;
  }
  return out;
}

/** Mix of liked and favorited arts: favorites first (they are loved more), alternating, no repeats. */
export function pickMixed(likes, favorites, n = 6) {
  const favs = pickForAnalysis(favorites, n);
  const lks = pickForAnalysis(likes, n);
  const out = [];
  const seen = new Set();
  for (let i = 0; out.length < n && (i < favs.length || i < lks.length); i++) {
    for (const p of [favs[i], lks[i]]) {
      if (p && out.length < n && !seen.has(postKey(p))) { seen.add(postKey(p)); out.push(p); }
    }
  }
  return out;
}

export const sigOf = posts => posts.map(p => postKey(p)).join('|');

const TAG_OK = /^[a-z0-9_()'.:-]+$/;

/** Reads the model's JSON: { summary, style, queries, artists }. Queries are cleaned to <=2 tags each; artists are single tags merged in as queries. */
export function parseTasteReply(text) {
  const raw = String(text || '');
  const a = raw.indexOf('{');
  const b = raw.lastIndexOf('}');
  let obj = null;
  if (a >= 0 && b > a) { try { obj = JSON.parse(raw.slice(a, b + 1)); } catch { obj = null; } }
  if (!obj) return { summary: '', style: '', queries: [], artists: [] };
  const seen = new Set();
  const queries = [];
  for (const q of Array.isArray(obj.queries) ? obj.queries : []) {
    const tags = String(q || '').toLowerCase().split(/\s+/).map(t => t.trim()).filter(t => TAG_OK.test(t) && !t.startsWith('rating:') && !t.startsWith('order:')).slice(0, 2);
    const s = tags.join(' ');
    if (s && !seen.has(s)) { seen.add(s); queries.push(s); }
    if (queries.length >= 8) break;
  }
  const artists = [];
  for (const a of Array.isArray(obj.artists) ? obj.artists : []) {
    const t = String(a || '').toLowerCase().trim().replace(/\s+/g, '_');
    if (TAG_OK.test(t) && !artists.includes(t)) artists.push(t);
    if (artists.length >= 4) break;
  }
  // Similar-style artists are searched like any other query (after the content ones)
  for (const a of artists) if (!seen.has(a) && queries.length < 12) { seen.add(a); queries.push(a); }
  return { summary: String(obj.summary || '').slice(0, 600), style: String(obj.style || '').slice(0, 600), queries, artists };
}

const SYSTEM = `Ты помогаешь подбирать арты в booru. Тебе показывают арты, которые пользователь лайкнул или добавил в избранное (избранное — самое любимое). Посмотри на сами картинки как обычный человек: что на них изображено, какие персонажи, поза, одежда, обстановка, сюжет, настроение, цвета. Отдельно оцени СТИЛЬ рисунка: линии, раскраска, техника, детализация, эпоха. Найди то, что объединяет арты.
Ответь ТОЛЬКО одним JSON-объектом: {"summary":"2-3 предложения по-русски о содержании, которое нравится","style":"3-4 предложения по-русски о стиле: линии и контур, цвета и палитра, тени и свет, композиция и ракурс, детализация, настроение, техника (цифровая, акварель, пиксель, 3D и т.п.)","queries":["тег1 тег2", ...],"artists":["автор1", ...]}.
В "queries" дай 8-10 поисковых запросов для booru (Danbooru): каждый — 1-2 тега в нижнем регистре через подчёркивание (например "blue_hair", "1girl beach", "night_sky"). Часть запросов про содержание, часть про стиль (например "flat_color", "sketch", "watercolor_(medium)", "soft_focus"). Теги должны существовать на Danbooru и быть разнообразными. Не используй rating: и order:.
В "artists" назови до 4 авторов на Danbooru (имя тега автора), у которых похожий стиль, если уверен в них; иначе пустой список.`;

/** Downloads a small copy of an image as a JPEG data URL (for the model). */
export async function loadSmallImage(url, max = 512) {
  const blob = await (await httpFetch(url, { timeoutMs: 30000 })).blob();
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}

/**
 * Looks at the last liked arts and stores the queries in the preferences.
 * Skips when nothing changed or when it is too early, unless `force`.
 * Returns { ok, skipped?, summary, queries, error? }.
 */
export async function syncAiTaste({ force = false, count = 6, now = Date.now() } = {}) {
  const cfg = readAiConfig();
  if (!cfg.key) return { ok: false, error: 'Сначала вставьте API-ключ в «Меню → ИИ-помощник → ⚙️».' };
  const prefs = (await StorageService.getPreferences()) || {};
  const likes = await StorageService.getInteractions('like');
  let favorites = [];
  try { favorites = await StorageService.getInteractions('favorite'); } catch { /* no favorites yet */ }
  const posts = pickMixed(likes, favorites, count);
  if (!posts.length) return { ok: false, error: 'Пока нет лайкнутых или избранных артов-картинок для анализа.' };
  const sig = sigOf(posts);
  if (!force && prefs.aiTasteSig === sig && now - (prefs.aiTasteAt || 0) < SYNC_INTERVAL_MS) return { ok: true, skipped: true, summary: prefs.aiSummary || '', style: prefs.aiStyle || '', queries: prefs.aiQueries || [] };
  if (!force && now - (prefs.aiTasteAt || 0) < SYNC_INTERVAL_MS && Array.isArray(prefs.aiQueries) && prefs.aiQueries.length) return { ok: true, skipped: true, summary: prefs.aiSummary || '', queries: prefs.aiQueries };
  try {
    const images = [];
    for (const p of posts) { try { images.push(await loadSmallImage(previewUrl(p))); } catch { /* skip an art that does not load */ } }
    if (!images.length) return { ok: false, error: 'Не удалось загрузить картинки артов.' };
    const notes = loadNotes();
    const system = `${SYSTEM}${notes.length ? `\n\nЗаметки пользователя о его вкусе:\n- ${notes.join('\n- ')}` : ''}`;
    const text = await callAi(cfg, system, [{ role: 'user', content: `Вот ${images.length} артов, которые мне понравились (лайки и избранное). Что на них, какой у них стиль и что искать похожего?` }], images, 700);
    const { summary, style, queries } = parseTasteReply(text);
    if (!queries.length) return { ok: false, error: 'ИИ не вернул поисковых запросов. Проверьте, что выбранная модель умеет смотреть картинки.' };
    await StorageService.storePreferences({ aiQueries: queries, aiSummary: summary, aiStyle: style, aiTasteAt: now, aiTasteSig: sig });
    return { ok: true, summary, style, queries };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Не удалось связаться с ИИ' };
  }
}

/** Queries for one batch: three at a time, walking through the list. */
export function pickAiQueries(list, cursor = 0, n = 3) {
  const uniq = [...new Set((list || []).filter(Boolean))];
  if (!uniq.length) return { picked: [], cursor: 0 };
  const picked = [];
  for (let i = 0; i < Math.min(n, uniq.length); i++) picked.push(uniq[(cursor + i) % uniq.length]);
  return { picked, cursor: (cursor + n) % uniq.length };
}

const DESCRIBE_SYSTEM = `Ты переводишь описание арта простыми словами в поисковые запросы для booru (Danbooru).
Ответь ТОЛЬКО одним JSON-объектом: {"summary":"одна фраза по-русски, как ты понял описание","queries":["тег1 тег2", ...]}.
В "queries" дай 4-6 запросов от самого точного к более общему: каждый — 1-2 тега в нижнем регистре через подчёркивание (например "red_dress beach", "night_sky", "1girl ocean"). Если названы персонаж или франшиза, используй их теги в формате Danbooru (имя_(франшиза)). Теги должны существовать на Danbooru. Не используй rating: и order:.`;

/** Plain words -> tag queries. Returns { ok, summary, queries, error? }. */
export async function describeToQueries(description) {
  const cfg = readAiConfig();
  if (!cfg.key) return { ok: false, error: 'Сначала вставьте API-ключ в «Меню → ИИ-помощник → ⚙️».' };
  try {
    const text = await callAi(cfg, DESCRIBE_SYSTEM, [{ role: 'user', content: String(description || '').slice(0, 300) }], '', 400);
    const { summary, queries } = parseTasteReply(text);
    if (!queries.length) return { ok: false, error: 'ИИ не смог подобрать теги. Опишите чуть подробнее.' };
    return { ok: true, summary, queries };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Не удалось связаться с ИИ' };
  }
}

const DISLIKE_SYSTEM = `Пользователь только что поставил дизлайк арту. Посмотри на картинку и теги и спроси, что именно не понравилось.
Ответь ТОЛЬКО одним JSON-объектом: {"question":"один короткий вопрос по-русски","options":[{"tag":"тег","label":"короткая подпись по-русски"}]}.
В "options" дай 3-5 вариантов того, что могло не понравиться (персонаж, поза, стиль, сюжет, цвета, конкретная деталь). "tag" — тег Danbooru в нижнем регистре через подчёркивание: бери из списка тегов арта, а если нужного нет, подбери подходящий.`;

/** Reads { question, options:[{tag,label}] }. */
export function parseDislikeReply(text) {
  const raw = String(text || '');
  const a = raw.indexOf('{');
  const b = raw.lastIndexOf('}');
  let obj = null;
  if (a >= 0 && b > a) { try { obj = JSON.parse(raw.slice(a, b + 1)); } catch { obj = null; } }
  if (!obj) return { question: '', options: [] };
  const seen = new Set();
  const options = [];
  for (const o of Array.isArray(obj.options) ? obj.options : []) {
    const tag = String(o && o.tag || '').toLowerCase().trim().replace(/\s+/g, '_');
    if (!TAG_OK.test(tag) || seen.has(tag)) continue;
    seen.add(tag);
    options.push({ tag, label: String(o.label || tag.replace(/_/g, ' ')).slice(0, 40) });
    if (options.length >= 5) break;
  }
  return { question: String(obj.question || 'Что именно не понравилось?').slice(0, 160), options };
}

/** Asks the AI what in the art may have been disliked. Returns { ok, question, options, error? }. */
export async function askDislikeReason(post) {
  const cfg = readAiConfig();
  if (!cfg.key) return { ok: false, error: 'no-key' };
  try {
    const images = [];
    if (isStill(post)) { try { images.push(await loadSmallImage(previewUrl(post), 640)); } catch { /* tags only */ } }
    const text = await callAi(cfg, DISLIKE_SYSTEM, [{ role: 'user', content: `Теги арта:\n${describePost(post)}` }], images, 350);
    const r = parseDislikeReply(text);
    if (!r.options.length) return { ok: false, error: 'ИИ не предложил вариантов.' };
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Не удалось связаться с ИИ' };
  }
}

/** Thumbnails to compare with: newest liked/favorited still arts except `exceptKey`. */
export function compareCandidates(likes, favorites, exceptKey, n = 12) {
  return pickMixed(likes, favorites, n + 1).filter(p => postKey(p) !== exceptKey).slice(0, n);
}
