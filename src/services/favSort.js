// Sort order of the favourites list. Shared by the grid and the viewer so both show the same order.
export const FAV_SORTS = [
  { id: 'new', label: 'Сначала новые' },
  { id: 'old', label: 'Сначала старые' },
  { id: 'artist', label: 'По автору' },
  { id: 'score', label: 'По score' },
];
/** entries: [{ post, timestamp }] -> sorted array of posts */
export function sortFavorites(entries, mode = 'new') {
  const list = [...entries];
  const ts = e => Number(e.timestamp) || 0;
  if (mode === 'old') list.sort((a, b) => ts(a) - ts(b));
  else if (mode === 'artist') list.sort((a, b) => String((a.post && a.post.tag_string_artist) || '').localeCompare(String((b.post && b.post.tag_string_artist) || '')) || ts(b) - ts(a));
  else if (mode === 'score') list.sort((a, b) => (Number(b.post && b.post.score) || 0) - (Number(a.post && a.post.score) || 0));
  else list.sort((a, b) => ts(b) - ts(a));
  return list.map(e => e.post).filter(Boolean);
}
