/*
 * Whose Danbooru account the profile pages talk about: the signed-in one when
 * an API login is saved, otherwise a user name the person typed once.
 */
import BooruService from './BooruService.js';

const NAME_KEY = 'booruramen.danbooruProfileName';

export function getSavedName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; }
}

export function setSavedName(name) {
  try { localStorage.setItem(NAME_KEY, name); } catch { /* storage may be unavailable */ }
}

/** The user name to browse as, or '' when none is known yet. */
export async function resolveUserName() {
  const adapter = await BooruService.danbooru();
  if (adapter && adapter.isSignedIn) {
    try {
      const user = await adapter.getUserProfile();
      if (user && user.name) return user.name;
    } catch { /* fall back to the saved name */ }
  }
  return getSavedName();
}
