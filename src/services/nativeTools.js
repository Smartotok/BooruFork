// Page side of the Android file tools (MainActivity bridge, version 2). Every call checks that the
// installed app has the tool, so an older APK simply reports "not available".
const bridge = () => (typeof window !== 'undefined' ? window.BooruNative : null);
export function nativeFilesAvailable() { const b = bridge(); try { return !!b && typeof b.bridgeVersion === 'function' && b.bridgeVersion() >= 2; } catch { return false; } }
const parse = s => { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

/** Files the system shows under a folder like "Pictures/Boorufork/". */
export function listMedia(prefix, limit = 3000) { return nativeFilesAvailable() ? parse(bridge().listMedia(prefix, limit)) : []; }
export function readMediaBase64(id, maxBytes = 25 * 1024 * 1024) { return nativeFilesAvailable() ? String(bridge().readMediaBase64(id, maxBytes)) : 'error:not available'; }

/** Opens the folder chooser; resolves with the folder address or null. */
export function pickFolder() {
  return new Promise(resolve => {
    if (!nativeFilesAvailable()) { resolve(null); return; }
    window.__booruNativeFolder = uri => { window.__booruNativeFolder = null; resolve(uri || null); };
    bridge().pickFolder();
  });
}
export function listFolder(uri) { return nativeFilesAvailable() ? parse(bridge().listFolder(uri)) : []; }
export function readUriBase64(uri, maxBytes = 25 * 1024 * 1024) { return nativeFilesAvailable() ? String(bridge().readUriBase64(uri, maxBytes)) : 'error:not available'; }
export function saveToFolder(folderUri, name, mime, base64) { return nativeFilesAvailable() ? String(bridge().saveToFolder(folderUri, name, mime, base64)) : 'error:not available'; }

const KEY = 'booru-saved-folder';
export function savedFolder() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }
export function rememberFolder(uri) { try { localStorage.setItem(KEY, uri || ''); } catch { /* ignore */ } }
