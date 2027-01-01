// Danbooru accepts 3 search tags for everyone (6 for premium). The app sends the first
// ones to the server and checks the remaining ones on the phone, page by page.
export const SERVER_TAG_LIMIT = 3; // Danbooru: 3 tags for everyone, 6 for premium
const plain = t => t && !/^[-~]/.test(t) && !t.includes('*') && !t.includes(':') && !t.includes('{');

/** { server: [...], local: [...] }: what to send and what to check locally. */
export function splitSearchTags(tags, limit = SERVER_TAG_LIMIT) {
  const list = (tags || []).filter(Boolean);
  const server = [], local = [];
  for (const t of list) {
    if (plain(t) && server.length < limit) server.push(t); else local.push(t);
  }
  // Exclusions, wildcards and "key:value" tags beyond the limit are checked locally; if they fit, send them
  if (local.length && server.length + local.length <= limit) return { server: list, local: [] };
  return { server, local };
}

/** Does the post satisfy every locally checked tag? (-tag means "must not have") */
export function matchesLocalTags(post, local) {
  if (!local || !local.length) return true;
  const have = new Set(String(post.tag_string || '').split(' ').filter(Boolean));
  return local.every(t => {
    if (t.startsWith('-')) return !have.has(t.slice(1));
    if (t.startsWith('~')) return true; // OR groups cannot be checked one by one
    if (t.includes('*')) { const re = new RegExp('^' + t.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'); return [...have].some(h => re.test(h)); }
    if (t.startsWith('rating:')) return t.slice(7).split(',').some(r => String(post.rating || '')[0] === r[0]);
    if (t.includes(':')) return true; // other meta tags are left to the server
    return have.has(t);
  });
}
