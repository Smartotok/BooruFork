// Layout of the feed action buttons: where each one sits and the user's own buttons.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-feed-buttons');
export const BUILTIN_BUTTONS = ['like', 'dislike', 'favorite', 'menu'];
export const CUSTOM_ACTIONS = ['download', 'later', 'hideAuthor', 'ai', 'strike', 'menu', 'like', 'dislike', 'favorite', ...['browser','tags','original','fullscreen','slideshow','history','profile','compare','why','note','sameAuthor','less','dbfav','subscribe'].map(i => 'm_' + i)];

export function loadLayout() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY()) || '{}') || {};
    return { pos: o.pos && typeof o.pos === 'object' ? o.pos : {}, custom: Array.isArray(o.custom) ? o.custom.filter(c => c && c.id && c.action).slice(0, 12) : [] };
  } catch { return { pos: {}, custom: [] }; }
}
export function saveLayout(l) { try { localStorage.setItem(KEY(), JSON.stringify(l)); } catch { /* ignore */ } }
const clamp = v => Math.min(96, Math.max(4, Math.round(v * 10) / 10));
export function setPos(layout, id, x, y) { return { ...layout, pos: { ...layout.pos, [id]: { x: clamp(x), y: clamp(y) } } }; }
export function addCustom(layout, { label, icon, action }) {
  const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return { ...layout, custom: [...layout.custom, { id, label: String(label || '').trim().slice(0, 10) || 'Кнопка', icon: String(icon || '⚡').trim().slice(0, 4) || '⚡', action }] };
}
export function removeCustom(layout, id) { const pos = { ...layout.pos }; delete pos[id]; return { pos, custom: layout.custom.filter(c => c.id !== id) }; }
export const resetLayout = () => ({ pos: {}, custom: [] });
/** Inline style that pins a button at its saved spot (empty when it has none). */
export function pinStyle(layout, id) {
  const p = layout.pos[id];
  return p ? { position: 'fixed', left: `calc(${p.x}% - 2rem)`, top: `calc(${p.y}% - 2rem)`, margin: 0, touchAction: 'none' } : {};
}
