// Sources + logins/API keys also live in a private app file (Android). On
// start the file is read first and wins, so the sources are back even when the
// web storage was reset. Elsewhere this does nothing.
import { readPrivateFile, writePrivateFile, waitForBridge } from './nativeFiles.js';
import { getActiveProfile } from './ProfileService.js';

const KEYS = ['activeSources', 'sourceConfigs', 'customSources'];
const fileName = () => { let id = 'default'; try { id = getActiveProfile().id || 'default'; } catch { /* ignore */ } return `sources-${id}.json`; };

export function writeSourcesFile(data) {
  try {
    const out = {};
    for (const k of KEYS) if (data && data[k] !== undefined) out[k] = data[k];
    if (Object.keys(out).length) writePrivateFile(fileName(), JSON.stringify(out));
  } catch { /* best-effort */ }
}

/** Parsed file content, or null when there is none / it is broken. */
export function parseSourcesFile(text) {
  try {
    const d = JSON.parse(text || 'null');
    if (!d || typeof d !== 'object') return null;
    const out = {};
    if (Array.isArray(d.activeSources) && d.activeSources.length) out.activeSources = d.activeSources.filter(s => s && s.url);
    if (d.sourceConfigs && typeof d.sourceConfigs === 'object' && !Array.isArray(d.sourceConfigs)) out.sourceConfigs = d.sourceConfigs;
    if (Array.isArray(d.customSources)) out.customSources = d.customSources;
    return Object.keys(out).length ? out : null;
  } catch { return null; }
}

let restoring = null;
/** Reads the file once per launch and puts its sources into the saved preferences. */
export function ensureSourcesRestored() {
  if (!restoring) {
    restoring = (async () => {
      try {
        if (!(await waitForBridge())) return false;
        const data = parseSourcesFile(readPrivateFile(fileName()));
        if (!data) return false;
        const { default: StorageService } = await import('./StorageService.js');
        await StorageService.storePreferences(data);
        return true;
      } catch { return false; }
    })();
  }
  return restoring;
}
