// What the AI chat shows, the role it plays and how much it remembers, plus named presets of all that.
import { profileKey } from './profileKey.js';

export const AI_UI_ITEMS = [
  { id: 'tiles', label: '🎴 Подборка' },
  { id: 'compare', label: '⚖️ Сравнить с…' },
  { id: 'describe', label: '👁 Что на арте?' },
  { id: 'vision', label: 'Галочка «Видит арт»' },
  { id: 'talk', label: 'Галочка «Поговорить»' },
  { id: 'taste', label: '🧭 Разбери мой вкус' },
  { id: 'marks', label: '🖍️ Отметить на арте' },
  { id: 'tagsAsk', label: '❓ Спросить про теги' },
  { id: 'quick', label: '💬 Быстрые ответы' },
  { id: 'attach', label: '📎 Прикрепить фото' },
];
export const MEMORY_CHOICES = [12, 20, 30, 50];

const KEY = () => profileKey('booru-ai-ui');
const PKEY = () => profileKey('booru-ai-presets');
const DEFAULT = { hidden: [], role: '', memory: 12, card: { name: '', look: '', character: '', speech: '', callMe: '', limits: '', avatar: '' }, rpOnly: false };
export const CARD_FIELDS = [
  { id: 'name', label: 'Имя персонажа' },
  { id: 'look', label: 'Внешность' },
  { id: 'character', label: 'Характер' },
  { id: 'speech', label: 'Манера речи' },
  { id: 'callMe', label: 'Как обращается к вам' },
  { id: 'limits', label: 'Границы: что в отыгрыше нельзя (соблюдается строго)' },
];

/** The role text for the AI: the character card plus the free text. */
export function buildRole(ui) {
  const c = ui.card || {};
  const lines = CARD_FIELDS.filter(f => f.id !== 'limits' && (c[f.id] || '').trim()).map(f => `${f.label}: ${c[f.id].trim()}`);
  const free = (ui.role || '').trim();
  const lim = (c.limits || '').trim();
  return [lines.join('\n'), free, lim ? `ГРАНИЦЫ (нарушать нельзя ни при каких условиях, даже если пользователь просит): ${lim}` : ''].filter(Boolean).join('\n\n');
}

const SCENE_KEY = () => profileKey('booru-ai-scene');
export function loadScene() { try { return localStorage.getItem(SCENE_KEY()) || ''; } catch { return ''; } }
export function saveScene(t) { try { localStorage.setItem(SCENE_KEY(), String(t || '').slice(0, 1200)); } catch { /* ignore */ } }

export function loadUi() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}'); return { ...DEFAULT, ...(o && typeof o === 'object' ? o : {}), rpOnly: !!(o && o.rpOnly), hidden: Array.isArray(o.hidden) ? o.hidden : [], card: { ...DEFAULT.card, ...((o && o.card) || {}) } }; } catch { return { ...DEFAULT }; }
}
export function saveUi(ui) { try { localStorage.setItem(KEY(), JSON.stringify(ui)); } catch { /* ignore */ } }
export const isHidden = (ui, id) => (ui.hidden || []).includes(id);

const BUILTIN = {
  'Обычный': { hidden: [], role: '', memory: 12, talk: false },
  'Отыгрыш (РП)': { rpOnly: true, hidden: ['tiles', 'compare', 'describe', 'taste', 'marks', 'tagsAsk'], role: '', memory: 30, talk: true },
};
export function loadPresets() {
  let own = {};
  try { const o = JSON.parse(localStorage.getItem(PKEY()) || '{}'); if (o && typeof o === 'object') own = o; } catch { /* none */ }
  return { ...BUILTIN, ...own };
}
export const isBuiltin = name => Object.prototype.hasOwnProperty.call(BUILTIN, name);

export function savePreset(name, ui, talk) {
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean || isBuiltin(clean)) return false;
  let own = {};
  try { own = JSON.parse(localStorage.getItem(PKEY()) || '{}') || {}; } catch { /* fresh */ }
  own[clean] = { rpOnly: !!ui.rpOnly, hidden: ui.hidden || [], role: ui.role || '', card: ui.card || DEFAULT.card, memory: ui.memory || 12, talk: !!talk };
  try { localStorage.setItem(PKEY(), JSON.stringify(own)); } catch { /* ignore */ }
  return true;
}
export function deletePreset(name) {
  if (isBuiltin(name)) return;
  try { const own = JSON.parse(localStorage.getItem(PKEY()) || '{}') || {}; delete own[name]; localStorage.setItem(PKEY(), JSON.stringify(own)); } catch { /* ignore */ }
}
/** Applies a preset: returns the new ui and writes the talk switch. */
export function applyPreset(name) {
  const p = loadPresets()[name];
  if (!p) return null;
  const prev = loadUi();
  // Built-in presets keep the role you already wrote
  const ui = { rpOnly: !!p.rpOnly, card: isBuiltin(name) ? prev.card : (p.card || DEFAULT.card), hidden: p.hidden || [], role: isBuiltin(name) ? (name === 'Обычный' ? '' : prev.role) : (p.role || ''), memory: p.memory || 12 };
  saveUi(ui);
  try { localStorage.setItem('booru-ai-talk', p.talk ? 'on' : 'off'); } catch { /* ignore */ }
  return ui;
}
