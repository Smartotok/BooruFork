// Favorite tag combinations kept as one-tap buttons ("miku blue_hair").
export const MAX_SAVED = 20;

export const cleanQuery = text => String(text || '').trim().toLowerCase().split(/[\s,]+/).filter(Boolean).join(' ');

export function withSaved(list, query) {
  const q = cleanQuery(query);
  if (!q || list.some(s => s.query === q) || list.length >= MAX_SAVED) return list;
  return [...list, { query: q }];
}

export const withoutSaved = (list, query) => list.filter(s => s.query !== query);
