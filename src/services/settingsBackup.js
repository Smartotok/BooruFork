// One file with the app's settings: what the feed does, not the likes (those have their own backup).
// API keys are never written to the file.
import StorageService from './StorageService';
import { profileKey } from './profileKey.js';

export const SETTINGS_FILE = 'Boorufork-settings.json';
const PROFILE_KEYS = ['booru-feed-novelty', 'booru-feed-novelty-custom', 'booru-ai-notes', 'booru-ai-loved', 'booru-ai-taste-note-days', 'booru-ai-taste-note'];
const GLOBAL_KEYS = ['booru-ui-version', 'booru-translate-tags', 'booru-http-version'];

const SECRET = /key|token|password|secret/i;
/** A copy without anything that looks like a key, token or password (also inside custom sources). */
export function stripSecrets(value) {
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => !SECRET.test(k)).map(([k, v]) => [k, stripSecrets(v)]));
  return value;
}

export async function buildSettingsBackup() {
  const local = {};
  for (const k of PROFILE_KEYS) { const v = localStorage.getItem(profileKey(k)); if (v !== null) local[k] = v; }
  const globals = {};
  for (const k of GLOBAL_KEYS) { const v = localStorage.getItem(k); if (v !== null) globals[k] = v; }
  return { kind: 'boorufork-settings', v: 1, at: Date.now(), prefs: stripSecrets((await StorageService.getPreferences()) || {}), appSettings: stripSecrets((await StorageService.loadAppSettings()) || {}), local, globals };
}

/** Writes the file back into the app. Returns how many parts were restored. */
export async function restoreSettingsBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Это не файл настроек.'); }
  if (!data || data.kind !== 'boorufork-settings') throw new Error('Это не файл настроек Boorufork.');
  let n = 0;
  if (data.prefs && typeof data.prefs === 'object') { await StorageService.storePreferences(data.prefs); n++; }
  if (data.appSettings && typeof data.appSettings === 'object') {
    // keep the keys already on this phone: the file has none
    const cur = (await StorageService.loadAppSettings()) || {};
    await StorageService.saveAppSettings(mergeKeepingSecrets(cur, data.appSettings)); n++;
  }
  for (const [k, v] of Object.entries(data.local || {})) if (PROFILE_KEYS.includes(k)) { localStorage.setItem(profileKey(k), String(v)); n++; }
  for (const [k, v] of Object.entries(data.globals || {})) if (GLOBAL_KEYS.includes(k)) { localStorage.setItem(k, String(v)); n++; }
  return n;
}

/** Settings from the file over the current ones; key-like fields of the current ones survive. */
export function mergeKeepingSecrets(cur, incoming) {
  if (Array.isArray(incoming)) {
    return incoming.map((item, i) => (Array.isArray(cur) && cur[i] && typeof item === 'object' ? mergeKeepingSecrets(cur[i], item) : item));
  }
  if (incoming && typeof incoming === 'object') {
    const out = { ...incoming };
    for (const [k, v] of Object.entries(cur || {})) if (SECRET.test(k) && out[k] === undefined) out[k] = v;
    for (const [k, v] of Object.entries(out)) if (cur && typeof v === 'object' && v) out[k] = mergeKeepingSecrets(cur[k], v);
    return out;
  }
  return incoming;
}
