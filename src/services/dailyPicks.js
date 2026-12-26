// "Подборка дня": five fresh arts fixed once per day on the For you page,
// so the day's selection does not change with every refresh.
import { getActiveProfile } from './ProfileService.js';

export const PICKS_COUNT = 10;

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
    return v && v.v === 2 && v.day === dayKeyOf(now) && Array.isArray(v.posts) ? v.posts : [];
  } catch { return []; }
}

/** The first `n` posts that are still images (picks are shown as pictures). */
export function choosePicks(posts, n = PICKS_COUNT, prefs = null) {
  const list = (posts || []).filter(p => p && p.id && (p.preview_file_url || p.sample_url));
  return (prefs ? rankByTaste(list, prefs) : list).slice(0, n);
}

const asList = v => (Array.isArray(v) ? v : []);
/** Scores arts by the saved taste; arts with a negative score are dropped. */
export function rankByTaste(posts, prefs) {
  const w = new Map();
  const put = (list, v) => asList(list).forEach(t => w.set(t, (w.get(t) || 0) + v));
  put(prefs.blockedTags, -9); put(prefs.dislikedTags, -3); put(prefs.likedTags, 1); put(prefs.favoriteTags, 3); put(prefs.moreTags, 3);
  const authors = new Set(asList(prefs.favoriteArtists));
  return posts.map(p => {
    let sc = 0;
    for (const t of String(p.tag_string || '').split(' ')) sc += w.get(t) || 0;
    for (const a of String(p.tag_string_artist || '').split(' ')) if (authors.has(a)) sc += 6;
    return { p, sc };
  }).filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc).map(x => x.p);
}

export function saveDailyPicks(posts, now = Date.now(), prefs = null) {
  const picks = choosePicks(posts, PICKS_COUNT, prefs);
  if (!picks.length) return [];
  try { localStorage.setItem(storageKey(), JSON.stringify({ v: 2, day: dayKeyOf(now), posts: picks })); } catch { /* ignore */ }
  return picks;
}
