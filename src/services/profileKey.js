/**
 * Per-profile localStorage keys. The default profile keeps the plain key (so
 * existing data stays where it was); every other profile gets its own copy.
 */
import { getActiveProfile, DEFAULT_PROFILE_ID } from './ProfileService.js';

export const profileKey = (base) => {
  try {
    const id = getActiveProfile().id;
    return !id || id === DEFAULT_PROFILE_ID ? base : `${base}:${id}`;
  } catch { return base; }
};
