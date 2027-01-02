/**
 * Diversity.js
 * Greedy MMR-style re-ranking so the feed does not serve runs of the same
 * artist, character or near-identical image, even when each one scores well
 * on its own. Relevance still dominates: a candidate only loses its place when
 * something almost as good and less repetitive is available.
 */

export const DIVERSITY_WINDOW = 5;
export const DIVERSITY_LAMBDA = 0.35;
// Hard rule: at most one art per artist in any ARTIST_WINDOW posts in a row
export const ARTIST_WINDOW = 10;
// Same rule for characters: at most CHARACTER_MAX arts of one character in any ARTIST_WINDOW posts
export const CHARACTER_MAX = 3;

// How often the rule had to give way: `checked` picks made, `conceded` picks that broke it (no other post was left)
const concessionStats = { checked: 0, conceded: 0 };
export function diversityStats() { return { ...concessionStats }; }

const splitTags = value => (value || '').split(/\s+/).filter(Boolean);

function identity(post) {
  if (!post) return null;
  if (!post._identity) {
    Object.defineProperty(post, '_identity', {
      enumerable: false, configurable: true,
      value: {
        artist: new Set(splitTags(post.tag_string_artist)),
        character: new Set(splitTags(post.tag_string_character)),
        copyright: new Set(splitTags(post.tag_string_copyright)),
        hash: /^[a-f0-9]{16}$/i.test(post.imageAnalysis?.perceptualHash || '') ? post.imageAnalysis.perceptualHash : null,
      },
    });
  }
  return post._identity;
}

/** True when `max` or more of the posts in `history` share a tag of this kind with `post`. */
function tooMany(post, history, key, max) {
  const mine = splitTags(post?.[key]);
  if (!mine.length) return false;
  let count = 0;
  for (const shown of history) if (splitTags(shown?.[key]).some(name => mine.includes(name))) count++;
  return count >= max;
}

/** A post is blocked when its author already appears in the last posts, or its character too often. */
function blockedBy(post, history) {
  return tooMany(post, history, 'tag_string_artist', 1) || tooMany(post, history, 'tag_string_character', CHARACTER_MAX);
}

const shares = (a, b) => { for (const value of a) if (b.has(value)) return true; return false; };

function hammingHex(a, b) {
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { distance += x & 1; x >>= 1; }
  }
  return distance;
}

/** 0..1 redundancy between two posts. */
export function redundancy(a, b) {
  const x = identity(a), y = identity(b);
  if (!x || !y) return 0;
  if (x.hash && y.hash && hammingHex(x.hash, y.hash) <= 10) return 1;
  let similarity = 0;
  if (shares(x.artist, y.artist)) similarity += 0.6;
  if (shares(x.character, y.character)) similarity += 0.4;
  if (shares(x.copyright, y.copyright)) similarity += 0.2;
  return Math.min(1, similarity);
}

/**
 * Reorder scored candidates. `context` holds the posts the user sees right
 * before the first candidate, so the window carries across the boundary.
 * @param {Array<{post, score}>} scored
 * @param {Array<Object>} context
 * @returns {Array<{post, score}>}
 */
export function diversify(scored, context = [], { window = DIVERSITY_WINDOW, lambda = DIVERSITY_LAMBDA } = {}) {
  const remaining = [...scored].sort((a, b) => b.score - a.score);
  const recent = context.slice(-window);
  const artistHistory = context.slice(-(ARTIST_WINDOW - 1));
  const result = [];
  while (remaining.length) {
    let bestIndex = -1, bestValue = -Infinity;
    // Only the head of the list can win; scanning it keeps this linear-ish.
    const scan = Math.min(remaining.length, 25);
    for (let i = 0; i < scan; i++) {
      const candidate = remaining[i];
      if (blockedBy(candidate.post, artistHistory)) continue;
      let penalty = 0;
      for (const shown of recent) penalty = Math.max(penalty, redundancy(candidate.post, shown));
      const value = candidate.score - lambda * penalty;
      if (value > bestValue) { bestValue = value; bestIndex = i; }
    }
    // Nothing in the head is allowed: take the first allowed post further down, else the head
    if (bestIndex < 0) {
      bestIndex = remaining.findIndex(item => !blockedBy(item.post, artistHistory));
      if (bestIndex < 0) { bestIndex = 0; concessionStats.conceded++; }
    }
    concessionStats.checked++;
    const [chosen] = remaining.splice(bestIndex, 1);
    result.push(chosen);
    recent.push(chosen.post);
    if (recent.length > window) recent.shift();
    artistHistory.push(chosen.post);
    if (artistHistory.length > ARTIST_WINDOW - 1) artistHistory.shift();
  }
  return result;
}

/** Reorders so no more than `maxRun` neighbours share the same key (e.g. the artist). Nothing is dropped. */
export function spreadRuns(list, keyOf, maxRun = 2) {
  const out = [];
  const queue = [...list];
  while (queue.length) {
    let idx = 0;
    const tail = out.slice(-maxRun);
    if (tail.length === maxRun) {
      const k = keyOf(tail[0]);
      if (k && tail.every(x => keyOf(x) === k)) {
        const alt = queue.findIndex(x => keyOf(x) !== k);
        if (alt > 0) idx = alt;
      }
    }
    out.push(queue.splice(idx, 1)[0]);
  }
  return out;
}
