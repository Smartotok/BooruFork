import { describe, it, expect } from 'vitest';
import { nextTagLists } from '../src/services/tagActions';

describe('nextTagLists', () => {
  const base = { likedTags: ['a'], dislikedTags: ['b'], boostedTags: [] };
  it('more = liked and boosted, not disliked', () => {
    expect(nextTagLists(base, 'more', 'b')).toEqual({ likedTags: ['a', 'b'], dislikedTags: [], boostedTags: ['b'] });
  });
  it('like removes the boost', () => {
    expect(nextTagLists({ likedTags: ['a'], dislikedTags: [], boostedTags: ['a'] }, 'like', 'a').boostedTags).toEqual([]);
  });
  it('dislike moves a liked tag over', () => {
    expect(nextTagLists({ likedTags: ['a'], dislikedTags: [], boostedTags: ['a'] }, 'dislike', 'a')).toEqual({ likedTags: [], dislikedTags: ['a'], boostedTags: [] });
  });
  it('block drops the tag from both manual lists', () => {
    expect(nextTagLists({ likedTags: ['a'], dislikedTags: ['a'], boostedTags: [] }, 'block', 'a')).toEqual({ likedTags: [], dislikedTags: [], boostedTags: [] });
  });
  it('copes with missing preferences', () => {
    expect(nextTagLists(null, 'like', 'x')).toEqual({ likedTags: ['x'], dislikedTags: [], boostedTags: [] });
  });
});
