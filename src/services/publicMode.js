// "На людях": one tap switches the feed to safe arts only, a second tap brings the old ratings back.
const KEY = 'booru-public-mode-prev';
export const publicModeOn = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };

/** Returns the ratings to apply after a tap, given the current ones. */
export function nextRatings(current) {
  try {
    const prev = localStorage.getItem(KEY);
    if (prev) { localStorage.setItem(KEY, ''); const list = JSON.parse(prev); return Array.isArray(list) && list.length ? list : ['general']; }
    localStorage.setItem(KEY, JSON.stringify(current && current.length ? current : ['general']));
  } catch { /* ignore */ }
  return ['general'];
}
