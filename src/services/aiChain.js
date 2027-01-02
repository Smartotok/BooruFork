// A chain of AI connections: the main one first, then the extras in the order the user set.
// When one runs out of limit or fails, the next one answers. A failed connection "sleeps"
// for a while so the following requests skip it at once (fast).
import { profileKey } from './profileKey.js';

/** Accepts a site root like https://host/api/v1 and adds /chat/completions when it is missing. */
export function normalizeUrl(url, kind = 'openai') {
  let u = String(url || '').trim().replace(/\s+/g, '');
  if (!u || kind === 'anthropic') return u;
  // Gemini serves its OpenAI-compatible API only under /v1beta/openai: other Gemini paths answer with a web page (404)
  if (/generativelanguage\.googleapis\.com/i.test(u) && !/\/openai\//i.test(u)) return 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  if (/\/(chat\/completions|messages|completions)$/i.test(u)) return u;
  u = u.replace(/\/+$/, '');
  return `${u}/chat/completions`;
}
/** Site root for listing models: ".../v1/chat/completions" -> ".../v1". */
export function baseOf(url) { return String(url || '').trim().replace(/\/+$/, '').replace(/\/(chat\/completions|completions|messages)$/i, ''); }

export function chainOf(cfg) {
  if (!cfg) return [];
  const list = [cfg];
  if (cfg.backup && cfg.backup.key) list.push(cfg.backup);
  if (Array.isArray(cfg.extras)) list.push(...cfg.extras);
  return list.filter(e => e && e.key && e.enabled !== false);
}
export const entryId = e => `${String(e.url || e.provider || '')}|${String(e.key || '').slice(-8)}`;

const KEY = () => profileKey('booru-ai-sleep');
function sleepMap() { try { return JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; } catch { return {}; } }
function saveSleep(m) { try { localStorage.setItem(KEY(), JSON.stringify(m)); } catch { /* ignore */ } }
export function sleepInfo(e) { const v = sleepMap()[entryId(e)]; return v && v.until > Date.now() ? v : null; }
export function wake(e) { const m = sleepMap(); delete m[entryId(e)]; saveSleep(m); }

/** Puts a failed connection to sleep; how long depends on the reason. */
export function markFailed(e, err) {
  const status = err && err.status; const msg = String((err && err.message) || '');
  let ms = 10 * 60 * 1000; let why = 'ошибка';
  if (status === 402 || /quota|daily|credit|balance|exceed|insufficient|лимит/i.test(msg)) { ms = Math.max(1, Number(e.resetHours) || 24) * 3600 * 1000; why = 'лимит'; }
  else if (status === 429) { ms = 2 * 60 * 1000; why = 'слишком часто'; }
  else if (status === 401 || status === 403) { ms = 6 * 3600 * 1000; why = 'ключ не принят'; }
  else if (status === 404) { ms = 60 * 60 * 1000; why = 'адрес неверный'; }
  else if (status === 400) { ms = 10 * 60 * 1000; why = 'запрос не принят'; }
  else if (status === 413 || /too large|tokens per minute|\bTPM\b/i.test(msg)) { ms = 60 * 1000; why = 'запрос больше лимита'; }
  else if (status === 503 || status === 529 || /high demand|overload/i.test(msg)) { ms = 5 * 60 * 1000; why = 'перегружен'; }
  const m = sleepMap(); m[entryId(e)] = { until: Date.now() + ms, why, at: Date.now() }; saveSleep(m);
}

/** Short label for the answer badge: "deepseek/deepseek-flash-free" -> "deepseek". */
export function vendorOf(e) {
  const model = String(e.model || '').trim();
  if (model.includes('/')) return model.split('/')[0];
  return (model.split(/[-:\s]/)[0] || e.provider || 'ИИ').slice(0, 14);
}

let lastVia = null;
export const setVia = (e, n, total) => { lastVia = total > 1 ? `${vendorOf(e)} · №${n}` : ''; };
export const getVia = () => lastVia || '';
