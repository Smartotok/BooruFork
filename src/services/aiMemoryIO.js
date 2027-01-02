// Export and import of the AI's memory one section at a time (each section is a separate JSON file).
import { profileKey } from './profileKey.js';
import { saveTextFileNative } from './nativeFiles.js';

export const MEMORY_SECTIONS = [
  { id: 'wishes', label: 'Пожелания', base: 'booru-ai-wishes', scoped: true },
  { id: 'notes', label: 'Заметки о вкусе', base: 'booru-ai-notes', scoped: true },
  { id: 'loved', label: 'Запомненные арты', base: 'booru-ai-loved', scoped: true },
  { id: 'liked-taste', label: 'Вывод о вкусе', base: 'booru-ai-liked-taste', scoped: true },
  { id: 'likes', label: 'Причины лайков', base: 'booru-ai-likes', scoped: false },
  { id: 'journal', label: 'Журнал ИИ', base: 'booru-ai-journal', scoped: true },
];

const keyOf = sec => (sec.scoped ? profileKey(sec.base) : sec.base);

/** Saves one section to a file (native save when the app has it, otherwise a browser download). */
export function exportSection(id) {
  const sec = MEMORY_SECTIONS.find(s => s.id === id);
  if (!sec) return false;
  let data = null;
  try { data = JSON.parse(localStorage.getItem(keyOf(sec)) || 'null'); } catch { data = null; }
  const text = JSON.stringify({ section: sec.id, data }, null, 2);
  const name = `booru-ai-${sec.id}.json`;
  const native = saveTextFileNative(name, text);
  if (native && native.ok) return true;
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Replaces one section with the one in the file. Returns { ok, label } or { ok: false, error }. */
export function importSection(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { return { ok: false, error: 'файл не читается' }; }
  const sec = MEMORY_SECTIONS.find(s => s.id === (obj && obj.section));
  if (!sec) return { ok: false, error: 'неизвестный раздел' };
  try { localStorage.setItem(keyOf(sec), JSON.stringify(obj.data)); } catch { return { ok: false, error: 'не сохранилось' }; }
  return { ok: true, label: sec.label };
}
