import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/services/BooruService.js', () => ({ default: { danbooru: vi.fn() } }));
vi.mock('../src/services/StorageService.js', () => ({ default: { getPreferences: vi.fn(), storePreferences: vi.fn() } }));
vi.mock('../src/services/danbooruUser.js', () => ({ resolveUserName: vi.fn() }));
import { extractFavoriteTags } from '../src/services/favoriteTaste';

const post = (artist, character, general) => ({ tag_string_artist: artist, tag_string_character: character, tag_string_copyright: '', tag_string_general: general });

describe('extractFavoriteTags', () => {
  it('keeps tags seen at least minCount times and prefers artists', () => {
    const posts = [
      post('kantoku', 'a', '1girl smile'), post('kantoku', 'a', '1girl smile'), post('kantoku', 'b', '1girl hat'),
      post('other', 'b', '1girl hat'),
    ];
    const tags = extractFavoriteTags(posts, { avoid: ['1girl'] }).map(t => t.tag);
    expect(tags).toContain('kantoku');
    expect(tags).not.toContain('1girl');
    expect(tags).not.toContain('other');
    expect(tags[0]).toBe('kantoku');
  });
  it('counts a tag once per post and tolerates empty input', () => {
    expect(extractFavoriteTags([post('x x x', '', '')], { minCount: 2 })).toEqual([]);
    expect(extractFavoriteTags(null)).toEqual([]);
  });
});
