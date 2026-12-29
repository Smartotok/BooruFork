// The AI writes, now and then, what the user seems to like and dislike.
// Shown in "Ваши вкусы"; refreshed on its own after the chosen number of days.
import { profileKey } from './profileKey.js';
import StorageService from './StorageService';
import { callAi, tasteSummary, loadNotes } from './aiAssistant.js';
import { readAiConfig } from './aiTaste.js';
import { loadLoved, describeLoved } from './lovedArts.js';

const NOTE_KEY = () => profileKey('booru-ai-taste-note');
const DAYS_KEY = () => profileKey('booru-ai-taste-note-days');
export const DAY_OPTIONS = [0, 1, 3, 7];
const DAY_MS = 24 * 60 * 60 * 1000;

export function readNote() {
  try { const v = JSON.parse(localStorage.getItem(NOTE_KEY()) || 'null'); return v && typeof v.text === 'string' ? v : null; } catch { return null; }
}
export function readDays() {
  const v = Number(localStorage.getItem(DAYS_KEY()));
  return DAY_OPTIONS.includes(v) && localStorage.getItem(DAYS_KEY()) !== null ? v : 3;
}
export function setDays(v) { try { localStorage.setItem(DAYS_KEY(), String(v)); } catch { /* ignore */ } }

/** True when a new note is due: auto-update on, and the last note is older than the interval. */
export function isDue(days, at, now = Date.now()) {
  return days > 0 && now - (at || 0) >= days * DAY_MS;
}

const SYSTEM = 'Ты помощник в приложении для просмотра артов. По данным о предпочтениях напиши по-русски коротко и тепло: '
  + '«Нравится:» 3–5 пунктов и «Не нравится:» 2–4 пункта (если данных мало, так и скажи). Без выдумок: только то, что следует из данных. До 900 символов. Если дана прошлая сводка, в конце добавь строку «Что изменилось:» и 1–2 пункта о том, что стало иначе.';

export async function generateNote({ force = false } = {}) {
  const cfg = readAiConfig();
  if (!cfg.key) return { ok: false, error: 'Сначала вставьте API-ключ в «Меню → ИИ-помощник → ⚙️».' };
  const prev = readNote();
  if (!force && !isDue(readDays(), prev && prev.at)) return { ok: true, skipped: true };
  const prefs = (await StorageService.getPreferences()) || {};
  const data = `${prev && prev.text ? 'Прошлая сводка:\n' + prev.text + '\n\n' : ''}${tasteSummary(prefs)}\n${loadNotes().length ? 'Заметки о пользователе: ' + loadNotes().join('; ') + '\n' : ''}${loadLoved().length ? 'Арты, которые особенно понравились:\n' + describeLoved() : ''}`;
  try {
    const text = String(await callAi(cfg, SYSTEM, [{ role: 'user', content: data }], '', 500) || '').trim();
    if (!text) return { ok: false, error: 'ИИ ответил пустым текстом.' };
    const note = { text, at: Date.now() };
    localStorage.setItem(NOTE_KEY(), JSON.stringify(note));
    return { ok: true, note };
  } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
}

/** Quiet background refresh: never throws. */
export async function maybeUpdateNote() {
  try { const r = await generateNote(); return r.note || null; } catch { return null; }
}
