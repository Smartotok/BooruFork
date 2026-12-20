// Tags are named differently from booru to booru: "insect" on Gelbooru is
// "bug" on Danbooru. Danbooru already redirects its own aliases when searching,
// but the other sources do not, so a multi-source search would find nothing
// on them. This finds the name each source actually uses.
//
// Danbooru's alias list serves as the dictionary (it is the largest one), and
// a candidate is only used if the source really has posts under that name.

const META_TERM = /[:*]/;
const MAX_CANDIDATES = 6;

/** Split a query into [{ prefix, name }]; metatags and wildcards come back with name = null. */
export function splitQuery(query) {
  return String(query || '').split(/\s+/).filter(Boolean).map(token => {
    const prefix = (token.match(/^[-~]/) || [''])[0];
    const name = token.slice(prefix.length);
    return { token, prefix, name: !name || META_TERM.test(name) ? null : name };
  });
}

/**
 * The name this adapter uses for `tag`, or `tag` itself when it already works
 * or nothing better is known.
 * @param {string} tag
 * @param {{ baseUrl: string, tagCount: (name: string) => Promise<number|null> }} adapter
 * @param {{ aliasTarget: Function, aliasSources: Function }} dictionary Danbooru adapter
 */
export async function resolveTag(tag, adapter, dictionary) {
  const own = await adapter.tagCount(tag);
  if (own === null || own > 0) return tag;           // unknown source or the tag works as is

  const target = await dictionary.aliasTarget(tag);  // "insect" -> "bug"
  const canonical = target || tag;
  const candidates = [];
  const add = name => { if (name && name !== tag && !candidates.includes(name)) candidates.push(name); };
  add(target);
  for (const name of await dictionary.aliasSources(canonical)) add(name); // "bug" <- "insect", "insects"
  if (!candidates.length) return tag;

  let best = tag;
  let bestCount = 0;
  for (const name of candidates.slice(0, MAX_CANDIDATES)) {
    const count = await adapter.tagCount(name);
    if (count && count > bestCount) { best = name; bestCount = count; }
  }
  return best;
}

/** Resolve every plain tag of a query for one adapter. Never throws; failures keep the original tag. */
export async function resolveQuery(query, adapter, dictionary, cache = new Map()) {
  const parts = splitQuery(query);
  const resolved = await Promise.all(parts.map(async part => {
    if (!part.name) return part.token;
    const key = `${adapter.baseUrl}|${part.name}`;
    if (!cache.has(key)) {
      cache.set(key, resolveTag(part.name, adapter, dictionary).catch(() => part.name));
    }
    return part.prefix + await cache.get(key);
  }));
  return resolved.join(' ');
}
