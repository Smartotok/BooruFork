// Whitelist tags are required ("AND"). A tag written with a leading ~ is an
// "OR" tag: a post needs at least one of the ~ tags (and every plain one).

export const isOrTag = tag => typeof tag === 'string' && tag.length > 1 && tag.startsWith('~');

/** Does a post (as a Set of its tags) satisfy the whitelist? */
export function whitelistMatches(postTags, whitelist) {
  const any = [];
  for (const raw of whitelist || []) {
    const tag = String(raw).toLowerCase();
    if (isOrTag(tag)) any.push(tag.slice(1));
    else if (!postTags.has(tag)) return false;
  }
  return any.length === 0 || any.some(tag => postTags.has(tag));
}

const tokens = query => String(query || '').split(/\s+/).filter(Boolean);

/** Gelbooru writes OR as "{a ~ b}"; one lone ~ tag is just a plain tag. */
export function orTermsForGelbooru(query) {
  const plain = [], any = [];
  for (const token of tokens(query)) (token.startsWith('~') && token.length > 1 ? any : plain).push(token);
  if (any.length === 0) return query;
  const names = any.map(t => t.slice(1));
  return [...plain, names.length === 1 ? names[0] : `{ ${names.join(' ~ ')} }`].join(' ');
}

/** Sources without OR search: leave the ~ tags out, the app filters them itself. */
export function dropOrTerms(query) {
  return tokens(query).filter(token => !(token.startsWith('~') && token.length > 1)).join(' ');
}
