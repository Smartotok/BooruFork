// Which searches fill the "For you" page. Each round asks for a few of the
// user's tags on their own and one pair of them, rotating through the list so
// scrolling keeps turning up new combinations.

export function buildForYouQueries(seeds, round, suffix = '', { combine = true } = {}) {
  const list = (seeds || []).filter(Boolean);
  if (!list.length) return [];
  const n = list.length;
  const page = Math.floor((round * 3) / n) + 1;
  const pick = offset => list[(round * 3 + offset) % n];
  const queries = [{ tags: pick(0) }, { tags: pick(1) }];
  if (combine && n >= 3) {
    const a = pick(0);
    const b = pick(2);
    if (a !== b) queries.push({ tags: `${a} ${b}` });
  }
  const seen = new Set();
  return queries
    .filter(q => (seen.has(q.tags) ? false : (seen.add(q.tags), true)))
    .map(q => ({ tags: `${q.tags}${suffix}`.trim(), page }));
}
