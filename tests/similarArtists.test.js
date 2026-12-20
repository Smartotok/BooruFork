import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/services/BooruService.js', () => ({ default: { danbooru: vi.fn() } }));
vi.mock('../src/services/StorageService.js', () => ({ default: { getPreferences: vi.fn(), storePreferences: vi.fn() } }));
import { mergeAuthorPool } from '../src/services/similarArtists';

describe('mergeAuthorPool', () => {
  it('has favourites twice as often and drops duplicates', () => {
    expect(mergeAuthorPool(['a', 'b'], ['c', 'a', 'c'])).toEqual(['a', 'b', 'c', 'a', 'b']);
  });
  it('is empty without favourites', () => {
    expect(mergeAuthorPool([], ['x'])).toEqual([]);
  });
});
