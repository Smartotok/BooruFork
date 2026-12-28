// Optional: show the highest-scored arts first inside each feed batch.
const KEY = 'booru-score-first';
export function scoreFirst() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setScoreFirst(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* ignore */ } }
export function sortByScore(list) {
  if (!scoreFirst() || !Array.isArray(list)) return list;
  return [...list].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
}
