// Remembers which arts were saved to the device (from any source) so they can be re-opened later.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-download-log');
export const MAX_LOGGED = 300;

const slim = p => ({
  id: p.id, source: p.source || '', rating: p.rating || '', file_ext: p.file_ext || '',
  file_url: p.file_url || '', sample_url: p.sample_url || '', preview_file_url: p.preview_file_url || '',
  large_file_url: p.large_file_url || '', image_width: p.image_width, image_height: p.image_height,
  tag_string: String(p.tag_string || '').slice(0, 700), tag_string_artist: String(p.tag_string_artist || '').slice(0, 200),
  tag_string_character: String(p.tag_string_character || '').slice(0, 200), tag_string_copyright: String(p.tag_string_copyright || '').slice(0, 200),
  tag_string_general: String(p.tag_string_general || '').slice(0, 700), score: p.score,
});

export function loadDownloads() {
  try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.post) : []; } catch { return []; }
}
export function recordDownload(post) {
  if (!post || post.id == null) return;
  try {
    const key = `${post.source || ''}|${post.id}`;
    const list = loadDownloads().filter(x => x.key !== key);
    list.push({ key, at: Date.now(), post: slim(post) });
    localStorage.setItem(KEY(), JSON.stringify(list.slice(-MAX_LOGGED)));
  } catch { /* the log is optional */ }
}
export function clearDownloadLog() { try { localStorage.removeItem(KEY()); } catch { /* ignore */ } }
