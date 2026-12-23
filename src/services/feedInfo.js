// Small pure helpers behind the feed overlays: who drew the post, which source
// it came from, how it is rated.

const KNOWN_HOSTS = [
  ['donmai.us', 'Danbooru'],
  ['gelbooru.com', 'Gelbooru'],
  ['safebooru.org', 'Safebooru'],
  ['rule34.xxx', 'Rule34'],
  ['konachan.com', 'Konachan'],
  ['konachan.net', 'Konachan'],
  ['yande.re', 'Yande.re'],
  ['pixiv.net', 'Pixiv'],
];

export function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

export function sourceLabel(url, name = '') {
  if (name) return name;
  const host = hostOf(url);
  if (!host) return 'Unknown';
  for (const [suffix, label] of KNOWN_HOSTS) if (host.endsWith(suffix)) return label;
  const word = host.split('.')[0];
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Two-letter badge for a source tile ("Danbooru" -> "Da"). */
export function sourceBadge(label) {
  const clean = String(label || '?').replace(/[^\p{L}\p{N}]/gu, '');
  return (clean.slice(0, 2) || '?').replace(/^./, c => c.toUpperCase());
}

export function sameSource(a, b) {
  if (!a || !b) return false;
  const hostA = hostOf(a);
  const hostB = hostOf(b);
  return hostA && hostA === hostB;
}

const RATINGS = {
  g: { letter: 'G', label: 'General', color: 'bg-green-600' },
  s: { letter: 'S', label: 'Sensitive', color: 'bg-yellow-600' },
  q: { letter: 'Q', label: 'Questionable', color: 'bg-orange-600' },
  e: { letter: 'E', label: 'Explicit', color: 'bg-red-600' },
};

export function ratingInfo(code) {
  const key = String(code || '').toLowerCase().charAt(0);
  if (RATINGS[key]) return RATINGS[key];
  if (key === 'x') return RATINGS.e;
  return { letter: '?', label: 'Unrated', color: 'bg-gray-600' };
}

export function prettyTag(tag) {
  return String(tag || '').replace(/_/g, ' ');
}

export function firstTags(tagString, limit = 2) {
  return String(tagString || '').split(/\s+/).filter(Boolean).slice(0, limit).map(prettyTag);
}

export function artistName(post) {
  const [first] = firstTags(post?.tag_string_artist, 1);
  return first || '';
}

export function characterLine(post) {
  const names = firstTags(post?.tag_string_character, 2);
  if (!names.length) return '';
  const extra = String(post?.tag_string_character || '').split(/\s+/).filter(Boolean).length - names.length;
  return names.join(', ') + (extra > 0 ? ` +${extra}` : '');
}
