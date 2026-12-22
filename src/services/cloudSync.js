// Cloud copy of all profiles in a private GitHub Gist, with the user's own
// token (classic token, scope "gist" only). It saves by itself; restoring is a
// button, and it adds the profiles as new ones instead of overwriting.
import { httpFetch } from './httpClient.js';
import { dumpAllProfiles } from './ProfileService.js';

const KEY = 'booru-gist-sync';
const API = 'https://api.github.com';
export const GIST_FILE = 'boorufork-backup.json';
export const GIST_DESCRIPTION = 'Boorufork backup';
export const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Boorufork';

export function readSync() {
  try { return { token: '', gistId: '', enabled: false, last: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { token: '', gistId: '', enabled: false, last: 0 }; }
}
export function writeSync(patch) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readSync(), ...patch })); } catch { /* ignore */ }
}
export const isSyncDue = (s, now = Date.now()) => !!s.enabled && !!s.token && now - (s.last || 0) >= SYNC_INTERVAL_MS;

const headers = token => ({ authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' });

async function api(token, path, options = {}) {
  const res = await httpFetch(`${API}${path}`, { timeoutMs: 60000, ...options, headers: headers(token) });
  if (res.status === 401) throw new Error('GitHub не принял токен. Создайте новый (права только «gist»).');
  if (res.status === 403 || res.status === 404) throw new Error('У токена нет доступа к Gist. Нужен классический токен с правом «gist».');
  if (!res.ok) throw new Error(`GitHub ответил ошибкой ${res.status}.`);
  return res.json();
}

/** The id of our backup gist among a user's gists, newest first, or ''. */
export function findGistId(list) {
  const hit = (Array.isArray(list) ? list : []).find(g => g && g.description === GIST_DESCRIPTION && g.files && g.files[GIST_FILE]);
  return hit ? hit.id : '';
}

async function ensureGist(token, known) {
  if (known) return known;
  const found = findGistId(await api(token, '/gists?per_page=100'));
  return found;
}

/** Uploads all profiles. Creates the private gist the first time. */
export async function uploadBackup({ now = Date.now() } = {}) {
  const s = readSync();
  if (!s.token) throw new Error('Сначала вставьте токен GitHub.');
  const content = JSON.stringify(await dumpAllProfiles({ light: true }));
  const files = { [GIST_FILE]: { content } };
  let id = await ensureGist(s.token, s.gistId);
  const data = id
    ? await api(s.token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) })
    : await api(s.token, '/gists', { method: 'POST', body: JSON.stringify({ description: GIST_DESCRIPTION, public: false, files }) });
  id = data.id || id;
  writeSync({ gistId: id, last: now });
  return { id, bytes: content.length };
}

/** Downloads the backup text (for importProfilesFromJson). */
export async function downloadBackup() {
  const s = readSync();
  if (!s.token) throw new Error('Сначала вставьте токен GitHub.');
  const id = await ensureGist(s.token, s.gistId);
  if (!id) throw new Error('В вашем GitHub не нашлось копии Boorufork.');
  const data = await api(s.token, `/gists/${id}`);
  const file = data.files && data.files[GIST_FILE];
  if (!file) throw new Error('В этом Gist нет файла копии.');
  writeSync({ gistId: id });
  if (!file.truncated && typeof file.content === 'string') return file.content;
  const raw = await httpFetch(file.raw_url, { timeoutMs: 60000, headers: headers(s.token) });
  if (!raw.ok) throw new Error('Не удалось скачать большой файл копии.');
  return raw.text();
}

/** Runs the upload when it is due (called a little after start). Never throws. */
export async function runCloudSyncIfDue() {
  try {
    if (!isSyncDue(readSync())) return null;
    return await uploadBackup();
  } catch { return null; }
}
