// Night theme by time of day: switches the look on the page only; the theme the user chose is kept as is.
import { applyTheme, THEME_PRESETS } from './ThemeService.js';
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-theme-schedule');
export function loadThemeSchedule() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY()) || 'null');
    if (!o || typeof o !== 'object') return { on: false, from: 22, to: 7, themeId: 'default' };
    return { on: !!o.on, from: clampH(o.from, 22), to: clampH(o.to, 7), themeId: THEME_PRESETS[o.themeId] ? o.themeId : 'default' };
  } catch { return { on: false, from: 22, to: 7, themeId: 'default' }; }
}
function clampH(v, d) { const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 23 ? n : d; }
export function saveThemeSchedule(s) { try { localStorage.setItem(KEY(), JSON.stringify(s)); } catch { /* ignore */ } }

export function inWindow(h, from, to) { return from < to ? (h >= from && h < to) : (h >= from || h < to); }

/** Starts the check (every minute). Returns a stop function. */
export function startThemeSchedule(store) {
  let night = false;
  const tick = () => {
    const s = loadThemeSchedule();
    const want = s.on && inWindow(new Date().getHours(), s.from, s.to);
    if (want === night) return;
    night = want;
    if (want) applyTheme(s.themeId, store.customTheme);
    else applyTheme(store.theme, store.customTheme);
  };
  tick();
  const timer = setInterval(tick, 60000);
  return () => clearInterval(timer);
}
