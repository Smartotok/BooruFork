// Full AI mode: the model LOOKS at your recent liked arts (small previews) and
// answers with what is actually in them, as booru search queries. Those queries
// then drive the feed and the "For you" page while the AI mode is on.
import StorageService from './StorageService.js';
import { httpFetch } from './httpClient.js';
import { postKey } from './postKey.js';
import { callAi, loadNotes } from './aiAssistant.js';

const CFG_KEY = 'booru-ai-config';
export const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const ANALYZE_COUNTS = [4, 6, 8];
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'zip', 'swf']);

export function readAiConfig() {
  try { return { provider: 'openai', key: '', model: '', url: '', ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') }; } catch { return { provider: 'openai', key: '' }; }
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

export const sigOf = posts => posts.map(p => postKey(p)).join('|');

const TAG_OK = /^[a-z0-9_()'.:\-]+$/;

/** Reads the model's JSON: { summary, queries:[ "tag1 tag2" ] }. Queries are cleaned to <=2 tags each. */
export function parseTasteReply(text) {
  const raw = String(text || '');
  const a = raw.indexOf('{');
  const b = raw.lastIndexOf('}');
  let obj = null;
  if (a >= 0 && b > a) { try { obj = JSON.parse(raw.slice(a, b + 1)); } catch { obj = null; } }
  if (!obj) return { summary: '', queries: [] };
  const seen = new Set();
  const queries = [];
  for (const q of Array.isArray(obj.queries) ? obj.queries : []) {
    const tags = String(q || '').toLowerCase().split(/\s+/).map(t => t.trim()).filter(t => TAG_OK.test(t) && !t.startsWith('rating:') && !t.startsWith('order:')).slice(0, 2);
    const s = tags.join(' ');
    if (s && !seen.has(s)) { seen.add(s); queries.push(s); }
    if (queries.length >= 8) break;
  }
  return { summary: String(obj.summary || '').slice(0, 600), queries };
}

const SYSTEM = `Ты помогаешь подбирать арты в booru. Тебе показывают арты, которые пользователь недавно лайкнул. Посмотри на сами картинки как обычный человек: что на них изображено, какие персонажи, поза, одежда, обстановка, сюжет, настроение, цвета, стиль рисунка. Найди то, что их объединяет.
Ответь ТОЛЬКО одним JSON-объектом: {"summary":"2-3 предложения по-русски о том, что нравится пользователю","queries":["тег1 тег2", ...]}.
В "queries" дай 6-8 поисковых запросов для booru (Danbooru): каждый — 1-2 тега в нижнем регистре через подчёркивание (например "blue_hair", "1girl beach", "night_sky"). Теги должны существовать на Danbooru, описывать увиденное и быть разнообразными. Не используй rating: и order:.`;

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
  const posts = pickForAnalysis(likes, count);
  if (!posts.length) return { ok: false, error: 'Пока нет лайкнутых артов-картинок для анализа.' };
  const sig = sigOf(posts);
  if (!force && prefs.aiTasteSig === sig && now - (prefs.aiTasteAt || 0) < SYNC_INTERVAL_MS) return { ok: true, skipped: true, summary: prefs.aiSummary || '', queries: prefs.aiQueries || [] };
  if (!force && now - (prefs.aiTasteAt || 0) < SYNC_INTERVAL_MS && Array.isArray(prefs.aiQueries) && prefs.aiQueries.length) return { ok: true, skipped: true, summary: prefs.aiSummary || '', queries: prefs.aiQueries };
  try {
    const images = [];
    for (const p of posts) { try { images.push(await loadSmallImage(previewUrl(p))); } catch { /* skip an art that does not load */ } }
    if (!images.length) return { ok: false, error: 'Не удалось загрузить картинки артов.' };
    const notes = loadNotes();
    const system = `${SYSTEM}${notes.length ? `\n\nЗаметки пользователя о его вкусе:\n- ${notes.join('\n- ')}` : ''}`;
    const text = await callAi(cfg, system, [{ role: 'user', content: `Вот ${images.length} артов, которые мне понравились. Что на них и что искать похожего?` }], images, 700);
    const { summary, queries } = parseTasteReply(text);
    if (!queries.length) return { ok: false, error: 'ИИ не вернул поисковых запросов. Проверьте, что выбранная модель умеет смотреть картинки.' };
    await StorageService.storePreferences({ aiQueries: queries, aiSummary: summary, aiTasteAt: now, aiTasteSig: sig });
    return { ok: true, summary, queries };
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
