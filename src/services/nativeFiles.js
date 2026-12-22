// Saving and picking a text file. On Android the native shell offers
// window.BooruNative (MediaStore Downloads + the system file picker);
// elsewhere the browser's share sheet, download link and file input are used.

const bridge = () => (typeof window !== 'undefined' ? window.BooruNative : undefined);

export const hasNativeFiles = () => {
  const b = bridge();
  return !!(b && typeof b.saveTextFile === 'function');
};

export const hasNativePicker = () => {
  const b = bridge();
  return !!(b && typeof b.pickJsonFile === 'function');
};

/**
 * Save text as a file. Resolves to { ok, where, method }:
 *   method 'native'   saved in Downloads/BooruRamen (where = its path)
 *   method 'share'    handed to the share sheet
 *   method 'download' browser download link (cannot be confirmed)
 *   method 'none'     nothing worked
 */
export async function saveTextFile(name, text) {
  if (hasNativeFiles()) {
    try {
      const answer = String(bridge().saveTextFile(name, text));
      if (answer.startsWith('ok:')) return { ok: true, method: 'native', where: answer.slice(3) };
      // fall through to the other methods, keeping the reason
      var nativeError = answer.replace(/^error:/, '');
    } catch (e) { nativeError = e && e.message; }
    void nativeError;
  }
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return { ok: true, method: 'share', where: name };
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return { ok: true, method: 'share', where: name, cancelled: true };
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return { ok: true, method: 'download', where: name };
  } catch { /* nothing left to try */ }
  return { ok: false, method: 'none', where: '' };
}

/** Copy text to the clipboard; true when it worked. */
export async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall back below */ }
  try {
    const area = document.createElement('textarea');
    area.value = text; area.style.position = 'fixed'; area.style.opacity = '0';
    document.body.appendChild(area); area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return !!ok;
  } catch { return false; }
}

/** Ask the system picker for a file; resolves to its text, or null when cancelled. */
export function pickTextFile(timeoutMs = 5 * 60 * 1000) {
  return new Promise((resolve, reject) => {
    if (!hasNativePicker()) { reject(new Error('picker unavailable')); return; }
    const timer = setTimeout(() => { delete window.__booruNativePicked; resolve(null); }, timeoutMs);
    window.__booruNativePicked = (text) => {
      clearTimeout(timer);
      delete window.__booruNativePicked;
      resolve(typeof text === 'string' ? text : null);
    };
    try { bridge().pickJsonFile(); } catch (e) { clearTimeout(timer); reject(e); }
  });
}

/** Saves through the Android shell only (never a download or share sheet). { ok, where } */
export function saveTextFileNative(name, text) {
  if (!hasNativeFiles()) return { ok: false, where: '' };
  try {
    const answer = String(bridge().saveTextFile(name, text));
    return answer.startsWith('ok:') ? { ok: true, where: answer.slice(3) } : { ok: false, where: answer };
  } catch (e) { return { ok: false, where: e && e.message ? e.message : '' }; }
}

/** Saves binary data (base64) through the Android shell so it appears in the gallery. { ok, where } */
export function saveBinaryNative(name, mime, base64) {
  const b = bridge();
  if (!(b && typeof b.saveBinaryFile === 'function')) return { ok: false, where: 'no-native' };
  try {
    const answer = String(b.saveBinaryFile(name, mime, base64));
    return answer.startsWith('ok:') ? { ok: true, where: answer.slice(3) } : { ok: false, where: answer };
  } catch (e) { return { ok: false, where: e && e.message ? e.message : '' }; }
}

/** Private app file (Android only). Returns true when written. */
export function writePrivateFile(name, text) {
  const b = bridge();
  if (!(b && typeof b.writePrivateFile === 'function')) return false;
  try { return String(b.writePrivateFile(name, text)) === 'ok'; } catch { return false; }
}

/** Reads a private app file; '' when missing or not on Android. */
export function readPrivateFile(name) {
  const b = bridge();
  if (!(b && typeof b.readPrivateFile === 'function')) return '';
  try { return String(b.readPrivateFile(name) || ''); } catch { return ''; }
}

/** The Android shell attaches its bridge a moment after the page starts. */
export async function waitForBridge(ms = 2500) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const b = bridge();
    if (b && typeof b.readPrivateFile === 'function') return true;
    if (typeof navigator !== 'undefined' && !/Android/i.test(navigator.userAgent || '')) return false;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
}
