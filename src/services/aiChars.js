// Several RP characters: each keeps its own card, role, scene notes and chat.
import { profileKey } from './profileKey.js';
import { loadUi, saveUi, loadScene, saveScene } from './aiUi.js';
import { loadChat, saveChat } from './aiAssistant.js';

const KEY = () => profileKey('booru-ai-chars');
const EMPTY_CARD = { name: '', look: '', character: '', speech: '', callMe: '', limits: '', avatar: '' };

export function loadChars() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}'); return { active: o.active || '', list: Array.isArray(o.list) ? o.list : [] }; } catch { return { active: '', list: [] }; }
}
function store(o) { try { localStorage.setItem(KEY(), JSON.stringify(o)); } catch { /* ignore */ } }

/** Writes the live card/role/scene/chat into the active character's slot. */
export function snapshotActive() {
  const o = loadChars();
  const ch = o.list.find(c => c.id === o.active);
  if (!ch) return;
  const ui = loadUi();
  ch.card = ui.card; ch.role = ui.role; ch.scene = loadScene();
  ch.chat = loadChat().slice(-30).map(m => ({ role: m.role, text: m.text, shown: m.shown || '', art: m.art || '' }));
  store(o);
}

function load(ch) {
  const ui = loadUi();
  saveUi({ ...ui, card: { ...EMPTY_CARD, ...(ch.card || {}) }, role: ch.role || '' });
  saveScene(ch.scene || '');
  saveChat(ch.chat || []);
}

export function addChar(name) {
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean) return null;
  snapshotActive();
  const o = loadChars();
  const ch = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: clean, card: { ...EMPTY_CARD, name: clean }, role: '', scene: '', chat: [] };
  o.list.push(ch); o.active = ch.id;
  store(o); load(ch);
  return ch;
}
// Turns the character off: back to the plain assistant. The character's chat is saved first.
export function deactivateChar() {
  snapshotActive();
  const o = loadChars();
  o.active = '';
  store(o);
  load({ card: {}, role: '', scene: '', chat: [] });
  return true;
}
export function switchChar(id) {
  snapshotActive();
  const o = loadChars();
  const ch = o.list.find(c => c.id === id);
  if (!ch) return false;
  o.active = id; store(o); load(ch);
  return true;
}
export function deleteChar(id) {
  const o = loadChars();
  o.list = o.list.filter(c => c.id !== id);
  if (o.active === id) o.active = '';
  store(o);
}
