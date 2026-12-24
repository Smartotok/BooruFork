// Brings likes, dislikes and favorites back from a backup file into the CURRENT profile.
import StorageService from './StorageService';
import { JOURNAL_FORMAT, rowsFromJournal } from './likesJournal.js';

export function interactionsFromBackup(text) {
  let payload;
  try { payload = JSON.parse(String(text).replace(/^\uFEFF/, '').trim()); } catch { throw new Error('Это не файл копии (не читается).'); }
  if (payload && payload.format === JOURNAL_FORMAT) return rowsFromJournal(payload);
  const entries = Array.isArray(payload && payload.profiles) ? payload.profiles : [payload];
  const rows = [];
  for (const e of entries) {
    const list = e && e.data && e.data.interactions;
    if (Array.isArray(list)) rows.push(...list);
  }
  return rows;
}

export async function restoreInteractions(text) {
  const rows = interactionsFromBackup(text);
  if (!rows.length) throw new Error('В файле нет лайков и дизлайков.');
  return StorageService.mergeInteractions(rows);
}

/** Journal files also carry the viewing history: it goes back too. Returns how many views were added. */
export async function restoreHistory(text) {
  let payload;
  try { payload = JSON.parse(String(text).replace(/^\uFEFF/, '').trim()); } catch { return 0; }
  if (!payload || payload.format !== JOURNAL_FORMAT || !Array.isArray(payload.history)) return 0;
  return StorageService.mergeHistory(payload.history);
}
