// "Only familiar" ↔ "more new": how much of the feed comes from outside the profile.
// balanced = 70% exact hits / 20% neighbouring topics / 10% wildcard (fresh and popular).
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-feed-novelty');
export const NOVELTY_MODES = [
  { id: 'familiar', label: 'Только знакомое', explore: 0.1, wildcard: 0.05 },
  { id: 'balanced', label: 'Баланс 70 / 20 / 10', explore: 0.2, wildcard: 0.1 },
  { id: 'new', label: 'Больше нового', explore: 0.35, wildcard: 0.2 },
];

const CUSTOM_KEY = () => profileKey('booru-feed-novelty-custom');
const clampPct = v => Math.max(0, Math.min(60, Math.round(Number(v) || 0)));
/** Own percentages: neighbours and wildcards (the rest is exact hits). */
export function getCustom() {
  try { const v = JSON.parse(localStorage.getItem(CUSTOM_KEY()) || 'null'); if (v) return { explore: clampPct(v.explore), wildcard: clampPct(v.wildcard) }; } catch { /* default */ }
  return { explore: 20, wildcard: 10 };
}
export function setCustom(explore, wildcard) {
  try { localStorage.setItem(CUSTOM_KEY(), JSON.stringify({ explore: clampPct(explore), wildcard: clampPct(wildcard) })); } catch { /* ignore */ }
}

export function getNoveltyId() {
  try { const v = localStorage.getItem(KEY()); return v === 'custom' || NOVELTY_MODES.some(m => m.id === v) ? v : 'balanced'; } catch { return 'balanced'; }
}
export function setNoveltyId(id) { try { localStorage.setItem(KEY(), id); } catch { /* ignore */ } }
export function noveltyShares(id = getNoveltyId()) {
  if (id === 'custom') { const c = getCustom(); return { explore: c.explore / 100, wildcard: c.wildcard / 100 }; }
  const m = NOVELTY_MODES.find(x => x.id === id) || NOVELTY_MODES[1];
  return { explore: m.explore, wildcard: m.wildcard };
}

/** How many of `total` slots go to neighbours and to wildcards. */
export function slotCounts(total, shares) {
  const wildcard = Math.round(total * shares.wildcard);
  const explore = Math.round(total * shares.explore);
  return { explore: Math.min(explore, total), wildcard: Math.min(wildcard, total) };
}
