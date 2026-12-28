// One-time hints per screen. Shown the first time a screen opens; can be turned off in settings.
import { profileKey } from './profileKey.js';

export const HINTS = {
  Home: 'Свайп или кнопки под артом: ❤ лайк, 👎 «Не то». Долгое нажатие открывает теги.',
  Favorites: 'Сортировка и фильтр по дате вверху. Нажмите арт, чтобы открыть его.',
  Likes: 'Здесь все ваши лайки. Их учитывает лента.',
  Subscriptions: 'Новые арты авторов из избранного собираются здесь.',
  AiHub: 'Здесь настройки ИИ: подключение, правила и память. «Полный чат (РП)» открывает чат на весь экран.',
  RecommendationSettings: 'Здесь настраивается лента. Каждый пункт можно выключить.',
};

const HINTS_ON = () => { try { return localStorage.getItem(profileKey('booru-hints')) !== 'off'; } catch { return true; } };
const SEEN = () => { try { return JSON.parse(localStorage.getItem(profileKey('booru-hints-seen')) || '{}') || {}; } catch { return {}; } };

// Returns the hint text for a screen the first time it opens, otherwise null.
export function hintFor(routeName) {
  if (!HINTS_ON() || !HINTS[routeName]) return null;
  const seen = SEEN();
  if (seen[routeName]) return null;
  seen[routeName] = 1;
  try { localStorage.setItem(profileKey('booru-hints-seen'), JSON.stringify(seen)); } catch { /* ignore */ }
  return HINTS[routeName];
}

export function setHintsOn(on) {
  try { localStorage.setItem(profileKey('booru-hints'), on ? 'on' : 'off'); } catch { /* ignore */ }
}
export function hintsOn() { return HINTS_ON(); }
