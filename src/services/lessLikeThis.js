const GENERIC = new Set(['1girl', '1boy', 'solo', 'looking_at_viewer', 'highres', 'absurdres', 'simple_background', 'white_background', 'commentary', 'commentary_request', 'translated', 'smile', 'blush', 'long_hair', 'short_hair', 'multiple_girls', '2girls', 'open_mouth']);
const split = v => String(v || '').split(' ').filter(Boolean);

/** What can be cut back for a post: its artist, up to 2 characters, up to 6 distinctive tags. */
export function lessLikeThisOptions(post) {
  return {
    artist: split(post && post.tag_string_artist)[0] || '',
    characters: split(post && post.tag_string_character).slice(0, 2),
    tags: split(post && post.tag_string_general).filter(t => !GENERIC.has(t)).slice(0, 6),
  };
}
