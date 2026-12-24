// Pure helpers for the Pixiv source: turn the feed's Danbooru-style query into
// a Pixiv search and a Pixiv search result into the post shape the app uses.
// Pixiv's web endpoints are unofficial and could not be tried from the build
// environment, so everything defensive lives here where it can be tested.

export const PIXIV_URL = 'https://www.pixiv.net';

const IGNORED_TERMS = /^(order|sort|age|user|fav|pool|score|id|date|width|height|ratio|filetype|md5|status|limit):/i;

/**
 * Split a feed query into Pixiv search words and the content mode.
 * rating:g/s -> safe only, rating:q/e -> R-18 only, otherwise everything the
 * account may see (safe only without a login session).
 */
export function parsePixivQuery(tags, hasSession = false) {
  const include = [];
  const exclude = [];
  const ratings = new Set();
  for (const raw of String(tags || '').split(/\s+/).filter(Boolean)) {
    const rating = raw.match(/^-?rating:(\w)/i);
    if (rating) {
      if (!raw.startsWith('-')) ratings.add(rating[1].toLowerCase());
      continue;
    }
    if (IGNORED_TERMS.test(raw.replace(/^-/, ''))) continue;
    const word = raw.replace(/^-/, '').replace(/_/g, ' ').replace(/[~*]/g, '').trim();
    if (!word) continue;
    (raw.startsWith('-') ? exclude : include).push(word);
  }
  const wantsSafe = ratings.has('g') || ratings.has('s');
  const wantsAdult = ratings.has('q') || ratings.has('e');
  let mode = hasSession ? 'all' : 'safe';
  if (wantsSafe && !wantsAdult) mode = 'safe';
  else if (wantsAdult && !wantsSafe) mode = hasSession ? 'r18' : 'safe';
  const word = [...include, ...exclude.map(w => `-${w}`)].join(' ');
  return { word, mode };
}

/**
 * Search results only carry a 250px square thumbnail. The ~1200px "master"
 * file sits at a predictable path next to it, so no per-post request is needed.
 */
export function masterUrl(thumbUrl) {
  if (!thumbUrl) return '';
  return String(thumbUrl)
    .replace(/\/c\/[^/]+\//, '/')
    .replace(/_(square|custom)1200(\.\w+)$/, '_master1200$2');
}

export function mapPixivRating(item) {
  const restrict = Number(item.xRestrict) || 0;
  if (restrict > 0) return 'e';
  return Number(item.sanityLevel) >= 4 ? 's' : 'g';
}

const toTag = text => String(text).trim().replace(/\s+/g, '_');

/** English name Pixiv gives a tag (from the search answer's tagTranslation), or the tag itself. */
const originalByEnglish = new Map();
export function englishTag(tag, translations) {
  const en = translations && translations[tag] && translations[tag].en;
  if (!en || typeof en !== 'string') return tag;
  const name = toTag(en).toLowerCase();
  if (name && name !== tag) originalByEnglish.set(name, tag);
  return name || tag;
}
/** A tag the user picked in English goes back to Pixiv in its original language. */
/** Remember that an English tag stands for this original one (so searching it goes back to Pixiv's wording). */
export function registerTagAlias(english, original) { if (english && original && english !== original) originalByEnglish.set(String(english).toLowerCase(), original); }
export const pixivOriginalTag = tag => originalByEnglish.get(String(tag).toLowerCase()) || tag;

export function normalizePixivItem(item, baseUrl = PIXIV_URL, translations = null) {
  const id = Number(item.id);
  const master = masterUrl(item.url);
  const tags = (Array.isArray(item.tags) ? item.tags : []).map(toTag).filter(Boolean).map(t => englishTag(t, translations));
  const artist = toTag(item.userName || '');
  const artworkUrl = `${PIXIV_URL}/artworks/${item.id}`;
  return {
    id,
    created_at: item.createDate || new Date().toISOString(),
    score: 0,
    width: item.width,
    height: item.height,
    image_width: item.width,
    image_height: item.height,
    file_ext: (master.match(/\.(\w+)$/) || [])[1] || 'jpg',
    file_url: master,
    large_file_url: master,
    sample_file_url: master,
    preview_file_url: item.url,
    rating: mapPixivRating(item),
    tag_string: tags.join(' '),
    tag_string_general: tags.join(' '),
    tag_string_artist: artist,
    tag_string_character: '',
    tag_string_copyright: '',
    tag_string_meta: item.pageCount > 1 ? `${item.pageCount}_pages` : '',
    page_count: Number(item.pageCount) || 1,
    uploader_name: item.userName || '',
    title: item.title || '',
    original_source: artworkUrl,
    post_url: artworkUrl,
    source: baseUrl,
  };
}

/** Pull the post list out of whichever envelope Pixiv answered with. */
export function extractPixivItems(json) {
  const body = json && json.body;
  if (!body || json.error) return [];
  const list = body.illust?.data || body.illustManga?.data || body.data || [];
  return Array.isArray(list)
    ? list.filter(item => item && item.id && item.url && !item.isAdContainer)
    : [];
}

/** Page picture addresses (regular ~1200px, original) out of /ajax/illust/<id>/pages. */
export function extractPixivPages(json) {
  const body = json && json.body;
  if (!Array.isArray(body) || json.error) return [];
  return body.map(p => p && p.urls ? { url: p.urls.regular || p.urls.small || p.urls.original, original: p.urls.original || p.urls.regular, width: p.width, height: p.height } : null).filter(x => x && x.url);
}
