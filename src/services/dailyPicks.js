// "Подборка дня": five fresh arts fixed once per day on the For you page,
// so the day's selection does not change with every refresh.
import { getActiveProfile } from './ProfileService.js';

export const PICKS_COUNT = 5;

export const dayKeyOf = (now = Date.now()) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const storageKey = () => {
  let id = 'default';
  try { id = getActiveProfile().id; } catch { /* registry not ready */ }
  return `booru-daily-picks:${id}`;
};

/** Today's picks, or [] when none were fixed yet. */
export function readDailyPicks(now = Date.now()) {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey()) || 'null');
    return v && v.day === dayKeyOf(now) && Array.isArray(v.posts) ? v.posts : [];
  } catch { return []; }
}

/** The first `n` posts that are still images (picks are shown as pictures). */
export function choosePicks(posts, n = PICKS_COUNT) {
  return (posts || []).filter(p => p && p.id && (p.preview_file_url || p.sample_url)).slice(0, n);
}

export function saveDailyPicks(posts, now = Date.now()) {
  const picks = choosePicks(posts);
  if (!picks.length) return [];
  try { localStorage.setItem(storageKey(), JSON.stringify({ day: dayKeyOf(now), posts: picks })); } catch { /* ignore */ }
  return picks;
}
