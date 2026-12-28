// Three kinds of media the feed can show: still images, GIFs and videos.
// Saved settings from before GIFs had their own switch have no `gifs` value:
// they keep the old behaviour (GIFs came along only when both images and
// videos were on).

const VIDEO_EXT = ['mp4', 'webm', 'zip'];

export function normalizeMedia(media) {
  const m = media || {};
  const images = !!m.images;
  const videos = !!m.videos;
  const gifs = m.gifs === undefined ? images && videos : !!m.gifs;
  // Nothing ticked would show nothing at all: treat it as everything
  if (!images && !videos && !gifs) return { images: true, videos: true, gifs: true };
  return { images, videos, gifs };
}

/** 'video' | 'gif' | 'image' for a post. */
export function mediaKind(post) {
  // Some sites send no file_ext: take the extension from the file link instead
  let ext = String((post && post.file_ext) || '').toLowerCase();
  if (!ext) {
    const url = String((post && (post.file_url || post.large_file_url)) || '').split(/[?#]/)[0];
    ext = (url.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
    ext = ext.toLowerCase();
  }
  if (VIDEO_EXT.includes(ext)) return 'video';
  if (ext === 'gif') return 'gif';
  return 'image';
}

export function postMatchesMedia(post, media) {
  const m = normalizeMedia(media);
  const kind = mediaKind(post);
  return kind === 'video' ? m.videos : kind === 'gif' ? m.gifs : m.images;
}

/** The `filetype:` search term (Danbooru syntax) for the chosen kinds, or ''. */
export function filetypeTerm(media) {
  const m = normalizeMedia(media);
  if (m.images && m.videos && m.gifs) return '-filetype:swf';
  if (m.images) {
    const out = [];
    if (!m.videos) out.push('mp4', 'webm');
    if (!m.gifs) out.push('gif');
    if (!m.videos) out.push('zip');
    return `-filetype:${[...out, 'swf'].join(',')}`;
  }
  const only = [];
  if (m.videos) only.push('mp4', 'webm', 'zip');
  if (m.gifs) only.push('gif');
  return `filetype:${only.join(',')}`;
}
