// Feed modes: named bundles of feed settings the user switches between
// ("обычный", "заморозка", "любимые авторы", or their own). A mode stores only
// the keys it cares about; applying it patches those and leaves the rest.

export const MODE_KEYS = [
  'freezeRecommendations', 'onlyFavoriteAuthors', 'aiMode', 'ratings', 'mediaType',
  'whitelistTags', 'blacklistTags', 'tagAlwaysInclude', 'tagNeverInclude',
];

export const DEFAULT_MODES = [
  { id: 'normal', name: 'Обычный', icon: '🌿', settings: { freezeRecommendations: false, onlyFavoriteAuthors: false, aiMode: false } },
  { id: 'frozen', name: 'Заморозка', icon: '🧊', settings: { freezeRecommendations: true, onlyFavoriteAuthors: false, aiMode: false } },
  { id: 'authors', name: 'Любимые авторы', icon: '⭐', settings: { freezeRecommendations: false, onlyFavoriteAuthors: true, aiMode: false } },
  { id: 'ai', name: 'ИИ-режим', icon: '🤖', settings: { freezeRecommendations: false, onlyFavoriteAuthors: false, aiMode: true } },
];

const clone = v => JSON.parse(JSON.stringify(v));

/** The user's modes, or the built-in ones while none are saved. */
export function modesOrDefault(list) {
  return Array.isArray(list) && list.length ? list : clone(DEFAULT_MODES);
}

/** Copies the mode keys out of a settings state. */
export function snapshotMode(state) {
  const out = {};
  for (const k of MODE_KEYS) if (state && state[k] !== undefined) out[k] = clone(state[k]);
  return out;
}

/** The settings patch a mode applies (only known keys). */
export function modePatch(mode) {
  const out = {};
  const s = (mode && mode.settings) || {};
  for (const k of MODE_KEYS) if (s[k] !== undefined) out[k] = clone(s[k]);
  return out;
}

/** The next mode after `activeId`, wrapping around. */
export function nextMode(list, activeId) {
  const modes = modesOrDefault(list);
  const i = modes.findIndex(m => m.id === activeId);
  return modes[(i + 1) % modes.length];
}

export const newModeId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
