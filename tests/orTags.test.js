import { describe, it, expect } from 'vitest';
import { whitelistMatches, orTermsForGelbooru, dropOrTerms } from '../src/services/whitelist';

describe('~ (or) tags', () => {
  const tags = new Set(['1girl', 'cat']);
  it('needs every plain tag and one of the ~ tags', () => {
    expect(whitelistMatches(tags, ['1girl', '~cat', '~dog'])).toBe(true);
    expect(whitelistMatches(tags, ['1girl', '~bird', '~dog'])).toBe(false);
    expect(whitelistMatches(tags, ['solo', '~cat'])).toBe(false);
    expect(whitelistMatches(tags, [])).toBe(true);
  });
  it('writes OR per engine', () => {
    expect(orTermsForGelbooru('1girl ~cat ~dog')).toBe('1girl { cat ~ dog }');
    expect(orTermsForGelbooru('1girl ~cat')).toBe('1girl cat');
    expect(dropOrTerms('1girl ~cat ~dog')).toBe('1girl');
  });
});
