// Saved chats: keep the current conversation aside and start a fresh one, or reopen an old one.
import { profileKey } from './profileKey.js';
import { loadChat, saveChat, clearChat } from './aiAssistant.js';

const KEY = () => profileKey('booru-ai-archive');
const MAX_SAVED = 30;

export function loadArchive() {
  try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.id && Array.isArray(x.messages)) : []; } catch { return []; }
}
function store(list) { try { localStorage.setItem(KEY(), JSON.stringify(list.slice(-MAX_SAVED))); } catch { /* ignore */ } }

// Title = the first thing the user wrote in that chat
function titleOf(messages) {
  const first = messages.find(m => m.role === 'user');
  const t = first ? String(first.text || '').replace(/\s+/g, ' ').trim() : '';
  return t ? t.slice(0, 40) : 'Пустой разговор';
}

/** Saves the current chat (if it has messages) and clears it for a new one. */
export function saveAndStartNew() {
  const messages = loadChat();
  if (messages.length) {
    const list = loadArchive();
    list.push({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: titleOf(messages), at: Date.now(), messages });
    store(list);
  }
  clearChat();
  return messages.length > 0;
}

/** Opens a saved chat: the current one is saved first, then the chosen one becomes current. */
export function openArchived(id) {
  const list = loadArchive();
  const pick = list.find(x => x.id === id);
  if (!pick) return false;
  if (loadChat().length) saveAndStartNew();
  const rest = loadArchive().filter(x => x.id !== id);
  store(rest);
  saveChat(pick.messages);
  return true;
}

export function deleteArchived(id) { store(loadArchive().filter(x => x.id !== id)); }
