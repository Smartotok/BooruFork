// What the AI wrote into the user's memory, newest first (wishes, strike notes, reasons, taste note).
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-ai-journal');
export const MAX_JOURNAL = 100;

export function readAiJournal() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY()) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

export function logAi(kind, text) {
  const list = readAiJournal();
  list.unshift({ kind: String(kind || ''), text: String(text || '').slice(0, 200), at: Date.now() });
  try { localStorage.setItem(KEY(), JSON.stringify(list.slice(0, MAX_JOURNAL))); } catch { /* storage full */ }
}
