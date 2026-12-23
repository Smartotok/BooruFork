// A readable summary of what the user likes: top tags, artists and the trend by month.
const top = (counts, n) => [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);

/** Top liked tags for each of the last weeks, newest first: [{ label, count, tags }]. */
export function weeklyTags(rows, { weeks = 4, perWeek = 4, now = Date.now() } = {}) {
  const WEEK = 7 * 24 * 3600 * 1000;
  const buckets = Array.from({ length: weeks }, () => ({ count: 0, tags: new Map() }));
  for (const r of rows || []) {
    if (!r || (r.type !== 'like' && r.type !== 'favorite')) continue;
    const age = Math.floor((now - (r.timestamp || now)) / WEEK);
    if (age < 0 || age >= weeks) continue;
    const post = r.metadata && r.metadata.post;
    buckets[age].count++;
    String((post && post.tag_string_general) || '').split(' ').filter(Boolean).forEach(t => bump(buckets[age].tags, t));
  }
  return buckets.map((b, i) => ({
    label: i === 0 ? 'Эта неделя' : i === 1 ? 'Прошлая неделя' : `${i} нед. назад`,
    count: b.count,
    tags: top(b.tags, perWeek).filter(([, n]) => n >= 2 || b.count < 4).map(([t]) => t),
  }));
}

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
  return { likes, dislikes, tags: top(liked, topTags), artists: top(artists, topArtists), disliked: top(disliked, 10), trend, weeks: weeklyTags(rows, { now }) };
}
