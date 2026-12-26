/** Tags that sit in both the liked and the disliked list. */
export function findConflicts(liked, disliked) {
  const d = new Set(Array.isArray(disliked) ? disliked : []);
  return (Array.isArray(liked) ? liked : []).filter(t => d.has(t));
}
