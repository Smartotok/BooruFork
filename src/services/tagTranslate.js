/* eslint-disable no-control-regex -- regexes below match control codes on purpose */
// Tag translation: foreign-language tags (Pixiv's Japanese, Chinese, Korean ones)
// become English so they read and search like the other boorus. Results are
// cached on the device; one request covers a whole batch of tags.
import { httpFetch } from './httpClient.js';

const CACHE_KEY = 'booru-tag-translations';
const SWITCH_KEY = 'booru-translate-tags';
const MAX_CACHE = 4000;
const ENDPOINT = 'https://translate.googleapis.com/translate_a/single';

/** The master switch (Advanced settings), per device. On by default. */
export function translateEnabled() {
  try { return localStorage.getItem(SWITCH_KEY) !== 'off'; } catch { return true; }
}
export function setTranslateEnabled(on) {
  try { localStorage.setItem(SWITCH_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

const AI_SWITCH_KEY = 'booru-translate-tags-ai';
export function aiTranslateEnabled() {
  try { return localStorage.getItem(AI_SWITCH_KEY) === 'on'; } catch { return false; }
}
export function setAiTranslateEnabled(on) {
  try { localStorage.setItem(AI_SWITCH_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

/** Asks the user's AI for English booru tags. Returns Map(original -> tag); empty when unavailable. */
async function aiTranslate(texts) {
  const out = new Map();
  try {
    const ai = await import('./aiAssistant.js');
    const cfg = ai.loadAiConfig();
    if (!cfg || !cfg.key) return out;
    const system = 'Переведи теги артов (booru) на английский. Верни ТОЛЬКО JSON-массив строк той же длины и в том же порядке: английский тег в нижнем регистре, слова через _, как на Danbooru. Если это имя персонажа или автора, дай общепринятую латинскую запись.';
    const raw = await ai.callAi(cfg, system, [{ role: 'user', content: JSON.stringify(texts) }], '', 1500);
    const m = String(raw || '').match(/\[[\s\S]*\]/);
    const arr = m ? JSON.parse(m[0]) : [];
    if (Array.isArray(arr) && arr.length === texts.length) texts.forEach((t, k) => { const v = asTag(arr[k]); if (v) out.set(t, v); });
  } catch { /* fall back to the translator */ }
  return out;
}

let cache = null;
function load() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch { cache = {}; }
  return cache;
}
function save() {
  try {
    const entries = Object.entries(load());
    if (entries.length > MAX_CACHE) cache = Object.fromEntries(entries.slice(-MAX_CACHE));
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch { /* ignore */ }
}

/** True when the tag has letters outside plain ASCII (Japanese, Cyrillic, ...). */
export const isForeign = tag => /[^\u0000-\u007f]/.test(String(tag || ''));
export const hasCyrillic = text => /[\u0400-\u04ff]/.test(String(text || ''));

/** Reads the answer of the translate endpoint into one string per requested line. */
export function parseTranslation(json, count) {
  const chunks = Array.isArray(json) && Array.isArray(json[0]) ? json[0] : [];
  const text = chunks.map(c => (Array.isArray(c) && typeof c[0] === 'string' ? c[0] : '')).join('');
  const lines = text.split('\n').map(s => s.trim());
  return lines.length === count ? lines : null;
}

/** Tag text -> plain tag: lowercase, words joined with underscores, odd symbols dropped. */
export const asTag = text => String(text || '').toLowerCase().trim().replace(/[\s\u3000]+/g, '_').replace(/[^a-z0-9_()'.\-:!]/g, '').replace(/^_+|_+$/g, '');

async function requestBatch(texts, from, to) {
  const url = `${ENDPOINT}?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(texts.join('\n'))}`;
  const response = await httpFetch(url, { timeoutMs: 15000 });
  if (!response.ok) throw new Error(`translate ${response.status}`);
  return parseTranslation(await response.json(), texts.length);
}

/**
 * Translates texts (tags with "_" read as spaces). Returns Map(original -> translated);
 * texts that could not be translated are simply missing from it.
 */
export async function translateMany(texts, { from = 'auto', to = 'en' } = {}) {
  const out = new Map();
  const store = load();
  const todo = [];
  for (const t of new Set(texts.filter(Boolean))) {
    const hit = store[`${from}|${to}|${t}`];
    if (hit) out.set(t, hit); else todo.push(t);
  }
  // A batch whose answer does not line up (the translator merged or split lines) is retried in halves,
  // down to single tags, so one odd tag does not leave 25 tags untranslated.
  if (todo.length && to === 'en' && aiTranslateEnabled()) {
    const left = [];
    for (let i = 0; i < todo.length; i += 40) {
      const part = todo.slice(i, i + 40);
      const got = await aiTranslate(part);
      for (const t of part) { const v = got.get(t); if (v) { out.set(t, v); store[`${from}|${to}|${t}`] = v; } else left.push(t); }
    }
    todo.length = 0; todo.push(...left);
    save();
  }
  const run = async part => {
    let lines = null, failed = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try { lines = await requestBatch(part.map(t => t.replace(/_/g, ' ')), from, to); failed = false; break; } catch { failed = true; }
    }
    if (failed) return; // offline or blocked: do not hammer the endpoint
    if (!lines) {
      if (part.length > 1) {
        const mid = Math.ceil(part.length / 2);
        await run(part.slice(0, mid)); await run(part.slice(mid));
      }
      return;
    }
    part.forEach((t, k) => { if (lines[k]) { out.set(t, lines[k]); store[`${from}|${to}|${t}`] = lines[k]; } });
  };
  for (let i = 0; i < todo.length; i += 25) await run(todo.slice(i, i + 25));
  if (todo.length) save();
  return out;
}

/** Foreign tags of a tag string -> English tags (Map original -> English tag). */
export async function englishTagMap(tags) {
  if (!translateEnabled()) return new Map();
  const foreign = [...new Set(tags.filter(isForeign))];
  if (!foreign.length) return new Map();
  const tr = await translateMany(foreign, { from: 'auto', to: 'en' });
  const map = new Map();
  for (const [orig, en] of tr) { const t = asTag(en); if (t && t !== orig) map.set(orig, t); }
  return map;
}
