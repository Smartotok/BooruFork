// "Similar to what I liked": the tags that repeat most in the latest liked arts.
const SKIP = new Set(['1girl', '1boy', 'solo', 'highres', 'absurdres', 'looking_at_viewer', 'simple_background', 'white_background', 'smile', 'blush', 'breasts', 'long_hair', 'short_hair']);

export function likedSimilarTags(interactions, { recent = 12, count = 3 } = {}) {
  const liked = (interactions || [])
    .filter(i => (i.type === 'like' || i.type === 'favorite') && i.metadata && i.metadata.post)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, recent);
  const score = new Map();
  for (const i of liked) {
    const p = i.metadata.post;
    const tags = [p.tag_string_character, p.tag_string_general, p.tag_string_copyright].join(' ').split(' ').filter(t => t && !SKIP.has(t));
    for (const t of new Set(tags)) score.set(t, (score.get(t) || 0) + 1);
  }
  return [...score.entries()].filter(([, n]) => n >= 2 || liked.length < 3)
    .sort((a, b) => b[1] - a[1]).slice(0, count).map(([t]) => t);
}
