import { describe, it, expect } from 'vitest';
import { sourceLabel, sourceBadge, sameSource, ratingInfo, artistName, characterLine } from '../src/services/feedInfo.js';

describe('feed info helpers', () => {
  it('names well-known sources and falls back to the host', () => {
    expect(sourceLabel('https://danbooru.donmai.us')).toBe('Danbooru');
    expect(sourceLabel('https://www.pixiv.net')).toBe('Pixiv');
    expect(sourceLabel('https://example.org/x')).toBe('Example');
    expect(sourceLabel('https://example.org', 'Mine')).toBe('Mine');
    expect(sourceLabel('')).toBe('Unknown');
  });
  it('matches a post source to a tile by host', () => {
    expect(sameSource('https://danbooru.donmai.us', 'https://danbooru.donmai.us/')).toBe(true);
    expect(sameSource('https://gelbooru.com', 'https://danbooru.donmai.us')).toBe(false);
    expect(sameSource(null, 'https://gelbooru.com')).toBe(false);
  });
  it('builds two-letter badges', () => {
    expect(sourceBadge('Danbooru')).toBe('Da');
    expect(sourceBadge('')).toBe('?');
  });
  it('maps ratings', () => {
    expect(ratingInfo('g').letter).toBe('G');
    expect(ratingInfo('e').color).toContain('red');
    expect(ratingInfo(undefined).letter).toBe('?');
  });
  it('reads artist and characters', () => {
    expect(artistName({ tag_string_artist: 'some_artist other' })).toBe('some artist');
    expect(characterLine({ tag_string_character: 'a_b c d' })).toBe('a b, c +1');
    expect(characterLine({})).toBe('');
  });
});
