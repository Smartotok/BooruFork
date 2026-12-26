// "Сравнить два арта": the first art is marked, the second one opens the comparison.
let marked = null;
export const markedForCompare = () => marked;
export const markForCompare = post => { marked = post || null; };
export const clearCompare = () => { marked = null; };
const split = v => String(v || '').split(' ').filter(Boolean);
/** Pure: tags both arts share and the ones only one of them has. */
export function compareTags(a, b) {
  const A = new Set(split(a.tag_string)), B = new Set(split(b.tag_string));
  return { both: [...A].filter(t => B.has(t)), onlyA: [...A].filter(t => !B.has(t)), onlyB: [...B].filter(t => !A.has(t)) };
}
