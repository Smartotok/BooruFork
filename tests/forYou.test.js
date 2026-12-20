import { describe, it, expect } from 'vitest';
import { buildForYouQueries } from '../src/services/forYou.js';

describe('for-you queries', () => {
  it('returns nothing without tags', () => {
    expect(buildForYouQueries([], 0)).toEqual([]);
  });
  it('asks for single tags and a pair, with the rating filter', () => {
    const queries = buildForYouQueries(['a', 'b', 'c', 'd'], 0, ' rating:g');
    expect(queries.map(q => q.tags)).toEqual(['a rating:g', 'b rating:g', 'a c rating:g']);
    expect(queries.every(q => q.page === 1)).toBe(true);
  });
  it('rotates through the tags and moves to later pages', () => {
    const first = buildForYouQueries(['a', 'b', 'c', 'd'], 0).map(q => q.tags);
    const second = buildForYouQueries(['a', 'b', 'c', 'd'], 1).map(q => q.tags);
    expect(second).not.toEqual(first);
    expect(buildForYouQueries(['a', 'b', 'c', 'd'], 2)[0].page).toBe(2);
  });
  it('copes with one or two tags and never repeats a query', () => {
    expect(buildForYouQueries(['a'], 3).map(q => q.tags)).toEqual(['a']);
    const two = buildForYouQueries(['a', 'b'], 0).map(q => q.tags);
    expect(new Set(two).size).toBe(two.length);
  });
});
