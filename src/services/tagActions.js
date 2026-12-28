// What tapping a tag in the post details can do. The manual lists live in the
// recommendation preferences: liked (x1.5), "more of this" (liked + boosted,
// stronger) and disliked. Blocking and searching use the feed's own lists.

// Extra action shown only on artist tags
export const ARTIST_ACTION = { id: 'favoriteArtist', icon: '⭐', label: 'Любимый' };

export const CAP_ACTION = { id: 'cap', icon: '⬇', label: 'Реже' };

export const FAVORITE_TAG_ACTION = { id: 'favoriteTag', icon: '💖', label: 'Любимый тег' };

export const TAG_ACTIONS = [
  { id: 'more', icon: '🔥', label: 'Больше' },
  { id: 'like', icon: '👍', label: 'Нравится' },
  { id: 'search', icon: '🔍', label: 'В поиск' },
  { id: 'block', icon: '🚫', label: 'Блок' },
  { id: 'dislike', icon: '👎', label: 'Не нравится' },
  { id: 'preview', icon: '🖼', label: 'Несколько' },
];

const without = (list, tag) => list.filter(t => t !== tag);
const withTag = (list, tag) => (list.includes(tag) ? list : [...list, tag]);

/** New { likedTags, dislikedTags, boostedTags } after one action on one tag. */
export function nextTagLists(prefs, action, tag) {
  let liked = Array.isArray(prefs && prefs.likedTags) ? prefs.likedTags : [];
  let disliked = Array.isArray(prefs && prefs.dislikedTags) ? prefs.dislikedTags : [];
  let boosted = Array.isArray(prefs && prefs.boostedTags) ? prefs.boostedTags : [];
  if (action === 'more') {
    liked = withTag(liked, tag); boosted = withTag(boosted, tag); disliked = without(disliked, tag);
  } else if (action === 'like') {
    liked = withTag(liked, tag); boosted = without(boosted, tag); disliked = without(disliked, tag);
  } else if (action === 'dislike' || action === 'block') {
    disliked = action === 'dislike' ? withTag(disliked, tag) : without(disliked, tag);
    liked = without(liked, tag); boosted = without(boosted, tag);
  }
  // Boosted tags are always liked ones
  boosted = boosted.filter(t => liked.includes(t));
  return { likedTags: liked, dislikedTags: disliked, boostedTags: boosted };
}

/** New favoriteArtists list after toggling `tag`; `added` says which way it went. */
export function toggleFavoriteArtist(prefs, tag) {
  const list = Array.isArray(prefs && prefs.favoriteArtists) ? prefs.favoriteArtists : [];
  const added = !list.includes(tag);
  return { favoriteArtists: added ? [...list, tag] : list.filter(t => t !== tag), added };
}

/** New favoriteTags list after toggling `tag`; `added` says which way it went. */
export function toggleFavoriteTag(prefs, tag) {
  const list = Array.isArray(prefs && prefs.favoriteTags) ? prefs.favoriteTags : [];
  const added = !list.includes(tag);
  return { favoriteTags: added ? [...list, tag] : list.filter(t => t !== tag), added };
}

/** Keeps only arts that carry at least one favorite tag (an empty list keeps everything). */
export function hasFavoriteTag(post, favoriteTags) {
  if (!favoriteTags || !favoriteTags.length) return true;
  const have = new Set(String((post && post.tag_string) || '').split(' '));
  return favoriteTags.some(t => have.has(t));
}

export const TAG_ACTION_MESSAGES = {
  favoriteTag: tag => `«${tag}» — любимый тег`,
  favoriteArtist: tag => `«${tag}» — любимый автор`,
  more: tag => `Буду показывать больше «${tag}»`,
  like: tag => `«${tag}» нравится`,
  dislike: tag => `«${tag}» не нравится`,
  block: tag => `«${tag}» в чёрном списке`,
  search: tag => `«${tag}» добавлен в поиск`,
};
