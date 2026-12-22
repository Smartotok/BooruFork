// Checks the active sources now and then, so a dead one is reported before
// the feed turns into an endless spinner.
import StorageService from './StorageService';
import BooruService from './BooruService';
import { diagnoseSource } from './sourceDiagnosis.js';

export const WATCH_INTERVAL_MS = 3 * 60 * 60 * 1000;

/** [{ url, name, text }] for every active source that does not answer. */
export async function checkActiveSources() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return [];
  let active = [];
  try { active = ((await StorageService.getPreferences()) || {}).activeSources || []; } catch { return []; }
  const failed = [];
  await Promise.all(active.filter(s => s && s.url).map(async s => {
    let message = '';
    try {
      const r = await BooruService.testConnectionForSources([s]);
      if (r.length && r[0].success) return;
      message = r.length ? r[0].message : '';
    } catch (e) { message = e && e.message; }
    failed.push({ url: s.url, name: s.name || s.url.replace(/^https?:\/\//, ''), text: diagnoseSource({ message, hasKey: !!s.apiKey }).text });
  }));
  return failed;
}
