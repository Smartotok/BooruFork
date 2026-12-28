// Short report of the last 7 days: how many arts were liked and which authors and tags came up most.
import StorageService from './StorageService';
const WEEK = 7 * 86400000;
export async function weeklyReport(now = Date.now()) {
  const likes = (await StorageService.getInteractions('like')) || [];
  const recent = likes.filter(i => i.value > 0 && now - (Number(i.timestamp) || 0) < WEEK);
  const artists = new Map(); const tags = new Map();
  for (const i of recent) {
    const p = (i.metadata && i.metadata.post) || {};
    for (const a of String(p.tag_string_artist || '').split(/\s+/).filter(Boolean)) artists.set(a, (artists.get(a) || 0) + 1);
    for (const t of String(p.tag_string_general || p.tag_string || '').split(/\s+/).filter(Boolean).slice(0, 40)) tags.set(t, (tags.get(t) || 0) + 1);
  }
  const top = m => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => ({ name, n }));
  return { liked: recent.length, artists: top(artists), tags: top(tags) };
}
