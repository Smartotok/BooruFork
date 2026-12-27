// "Сохранить на телефон": the original file of the open art goes to the gallery
// (Pictures/Boorufork, Movies/Boorufork) through the Android shell, or is
// downloaded by the browser when the app runs elsewhere.
import { httpFetch } from './httpClient.js';
import { saveBinaryNative } from './nativeFiles.js';
import { getDisplayableMediaUrl, refererForMediaUrl } from './mediaUrl.js';

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm' };
import { recordDownload } from './downloadLog.js';
export const MAX_NATIVE_BYTES = 25 * 1024 * 1024;

/** { url, name, mime } for a post, or null when it has no file. */
export function postFileInfo(post) {
  if (!post) return null;
  const url = post.file_url || post.large_file_url || post.sample_url || '';
  if (!url) return null;
  const fromUrl = (url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '';
  const ext = String(post.file_ext || fromUrl || 'jpg').toLowerCase();
  let host = 'booru';
  try { host = new URL(post.source && /^https?:/.test(post.source) ? post.source : url).hostname.replace(/^www\./, '').split('.')[0]; } catch { /* keep default */ }
  const safeHost = host.replace(/[^a-z0-9]/gi, '') || 'booru';
  return { url, name: `${safeHost}_${post.id}.${ext}`, mime: MIME[ext] || 'application/octet-stream' };
}

const toBase64 = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] || '');
  r.onerror = () => reject(new Error('Не удалось прочитать файл'));
  r.readAsDataURL(blob);
});

/** Saves the post. Returns { ok, where } or { ok:false, error }. */
export async function downloadPost(post, { prefix = '' } = {}) {
  const info = postFileInfo(post);
  if (info && prefix) info.name = `${prefix}_${info.name}`;
  if (!info) return { ok: false, error: 'У этого арта нет файла для сохранения.' };
  try {
    // Pixiv and Gelbooru refuse files without their Referer (403): such a file
    // goes through the same native route as viewing, which sends it.
    let res;
    const referer = refererForMediaUrl(info.url);
    if (referer) {
      const local = await getDisplayableMediaUrl(info.url);
      res = local && local !== info.url
        ? await fetch(local)
        : await httpFetch(info.url, { timeoutMs: 90000, headers: { Referer: referer } });
    } else {
      res = await httpFetch(info.url, { timeoutMs: 90000 });
    }
    if (!res.ok) return { ok: false, error: `Сайт не отдал файл (${res.status}).` };
    const blob = await res.blob();
    if (blob.size <= MAX_NATIVE_BYTES) {
      const saved = saveBinaryNative(info.name, info.mime, await toBase64(blob));
      if (saved.ok) { recordDownload(post); return { ok: true, where: saved.where }; }
      if (saved.where !== 'no-native') return { ok: false, error: `Не удалось сохранить: ${saved.where}` };
    }
    // Not on Android (or too big for the shell): a normal browser download
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href; a.download = info.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10000);
    recordDownload(post);
    return { ok: true, where: info.name };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Не удалось скачать файл.' };
  }
}
