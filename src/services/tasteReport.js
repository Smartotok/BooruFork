// A readable summary of what the user likes: top tags, artists and the trend by month.
const top = (counts, n) => [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);

/** rows: stored interactions ({type, timestamp, metadata:{post}}). */
export function buildTasteReport(rows, { topTags = 15, topArtists = 8, months = 6, now = Date.now() } = {}) {
  const liked = new Map();
  const disliked = new Map();
  const artists = new Map();
  const perMonth = new Map();
  let likes = 0;
  let dislikes = 0;
  for (const r of rows || []) {
    const post = r && r.metadata && r.metadata.post;
    const positive = r.type === 'like' || r.type === 'favorite';
    if (!positive && r.type !== 'dislike') continue;
    const tags = String((post && post.tag_string_general) || (post && post.tag_string) || '').split(' ').filter(Boolean);
    if (positive) {
      likes++;
      tags.forEach(t => bump(liked, t));
      String((post && post.tag_string_artist) || '').split(' ').filter(Boolean).forEach(a => bump(artists, a));
      const d = new Date(r.timestamp || now);
      bump(perMonth, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    } else {
      dislikes++;
      tags.forEach(t => bump(disliked, t));
    }
  }
  const trend = [];
  const base = new Date(now);
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    trend.push({ month: key, count: perMonth.get(key) || 0 });
  }
  return { likes, dislikes, tags: top(liked, topTags), artists: top(artists, topArtists), disliked: top(disliked, 10), trend };
}
