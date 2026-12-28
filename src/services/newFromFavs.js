// On app start (at most once a day): how many new arts appeared from favourite authors since the last check.
import StorageService from './StorageService';
import BooruService from './BooruService';
import { profileKey } from './profileKey.js';

const AT = () => profileKey('booru-fav-check-at');
const DAY = 86400000;
const iso = d => new Date(d).toISOString().slice(0, 10);

export async function checkNewFromFavorites(force = false) {
  try {
    const last = Number(localStorage.getItem(AT())) || 0;
    const now = Date.now();
    if (!force && last && now - last < DAY) return 0;
    localStorage.setItem(AT(), String(now));
    if (!last) return 0; // first run only sets the starting point
    const prefs = (await StorageService.getPreferences()) || {};
    const artists = (prefs.favoriteArtists || []).slice(0, 10);
    if (!artists.length) return 0;
    const adapter = await BooruService.danbooru();
    if (!adapter || typeof adapter.countPosts !== 'function') return 0;
    const since = iso(last);
    const counts = await Promise.all(artists.map(a => adapter.countPosts(`${a} date:>=${since}`)));
    return counts.reduce((sum, c) => sum + (Number(c) || 0), 0);
  } catch { return 0; }
}
