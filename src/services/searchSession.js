/*
 * The posts of the last tag search, kept in memory so the post viewer can
 * open them (it loads its posts by source name, like 'likes' or 'history').
 */
const session = { query: '', posts: [], page: 1, done: false };

export function getSearchSession() {
  return session;
}

export function setSearchSession(next) {
  // loadMore belongs to the screen that set it: never keep one from an earlier screen
  Object.assign(session, { loadMore: null }, next);
}

// "Similar to this art": tags handed to the tag search for its next opening
let pending = null;
export function setPendingSearch(tags) { pending = Array.isArray(tags) && tags.length ? tags : null; }
export function takePendingSearch() { const t = pending; pending = null; return t; }

const GENERIC = new Set(['1girl', '1boy', 'solo', 'looking_at_viewer', 'highres', 'absurdres', 'simple_background', 'white_background', 'long_hair', 'short_hair', 'smile', 'blush', 'breasts', 'multiple_girls', '2girls', 'open_mouth', 'commentary', 'commentary_request', 'translated']);

/** A search that looks like this post: its artist, up to 2 characters, up to 3 distinctive tags. */
export function similarTags(post) {
  const split = v => String(v || '').split(' ').filter(Boolean);
  const artist = split(post && post.tag_string_artist).slice(0, 1);
  const characters = split(post && post.tag_string_character).slice(0, 2);
  const general = split(post && post.tag_string_general).filter(t => !GENERIC.has(t)).slice(0, 3);
  return [...artist, ...characters, ...general];
}
