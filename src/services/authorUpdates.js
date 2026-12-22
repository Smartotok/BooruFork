// "New arts from favorite authors": compares the newest ids with what was seen last time.
export const MAX_AUTHORS = 10;

/** Posts newer than the last seen id (ids on a booru grow with time). */
export function countNew(posts, lastSeen) {
  const ids = (posts || []).map(p => Number(p.id)).filter(Number.isFinite);
  if (!lastSeen) return { count: 0, newest: ids.length ? Math.max(...ids) : 0, first: true };
  return { count: ids.filter(id => id > Number(lastSeen)).length, newest: ids.length ? Math.max(ids.length ? Math.max(...ids) : 0, Number(lastSeen)) : Number(lastSeen), first: false };
}
