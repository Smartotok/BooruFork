/*
 * The posts of the last tag search, kept in memory so the post viewer can
 * open them (it loads its posts by source name, like 'likes' or 'history').
 */
const session = { query: '', posts: [], page: 1, done: false };

export function getSearchSession() {
  return session;
}

export function setSearchSession(next) {
  Object.assign(session, next);
}
