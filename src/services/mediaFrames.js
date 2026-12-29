// Still frames of a GIF or video, so the AI can "watch" it: a few pictures in
// time order go to the model together.
import { httpFetch } from './httpClient.js';
import { mediaKind } from './mediaKinds.js';

export const FRAME_COUNT = 4;
const MAX_BYTES = 30 * 1024 * 1024;

/** Evenly spread moments inside a clip (not the very first/last instant). */
export function frameTimes(duration, count = FRAME_COUNT) {
  const d = Number(duration);
  if (!isFinite(d) || d <= 0) return [0];
  return Array.from({ length: count }, (_, i) => +(d * (i + 0.5) / count).toFixed(2));
}

function toDataUrl(source, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

async function videoFrames(blob, max) {
  const url = URL.createObjectURL(blob);
  try {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('video')); setTimeout(() => rej(new Error('video timeout')), 15000); });
    const out = [];
    for (const t of frameTimes(v.duration)) {
      await new Promise(res => { v.onseeked = res; setTimeout(res, 4000); v.currentTime = t; });
      if (v.videoWidth) out.push(toDataUrl(v, v.videoWidth, v.videoHeight, max));
    }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

async function gifFrames(blob, max) {
  if (typeof ImageDecoder === 'undefined') return firstFrame(blob, max);
  // eslint-disable-next-line no-undef -- ImageDecoder is a browser API, missing from the lint globals
  const dec = new ImageDecoder({ data: await blob.arrayBuffer(), type: blob.type || 'image/gif' });
  await dec.tracks.ready;
  const total = dec.tracks.selectedTrack.frameCount || 1;
  const out = [];
  for (let i = 0; i < FRAME_COUNT; i++) {
    const index = Math.min(total - 1, Math.floor(total * (i + 0.5) / FRAME_COUNT));
    const { image } = await dec.decode({ frameIndex: index });
    out.push(toDataUrl(image, image.displayWidth, image.displayHeight, max));
    image.close();
  }
  return out.filter((x, i) => out.indexOf(x) === i);
}

async function firstFrame(blob, max) {
  const bmp = await createImageBitmap(blob);
  return [toDataUrl(bmp, bmp.width, bmp.height, max)];
}

/** Frames (data URLs) for a GIF or video post; one picture for anything else. */
export async function loadPostFrames(post, max = 512) {
  const kind = mediaKind(post);
  const src = kind === 'image'
    ? (post.sample_url || post.large_file_url || post.file_url || post.preview_file_url)
    : (post.file_url || post.large_file_url || post.sample_url);
  if (!src) throw new Error('нет файла');
  const res = await httpFetch(src, { timeoutMs: 45000 });
  const blob = await res.blob();
  if (blob.size > MAX_BYTES) throw new Error('файл слишком большой');
  if (kind === 'video') return videoFrames(blob, max);
  if (kind === 'gif') return gifFrames(blob, max).catch(() => firstFrame(blob, max));
  return firstFrame(blob, Math.max(max, 768));
}
