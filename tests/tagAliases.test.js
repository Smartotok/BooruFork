import { describe, it, expect } from 'vitest';
import { splitQuery, resolveTag, resolveQuery } from '../src/services/tagAliases.js';

// Gelbooru-like source: knows "insect", not "bug"
const gelbooru = {
  baseUrl: 'https://gelbooru.com',
  counts: { insect: 5000, insects: 40, '1girl': 9000000 },
  async tagCount(name) { return this.counts[name] ?? 0; },
};
// Danbooru's alias list
const dictionary = {
  async aliasTarget(name) { return { insect: 'bug', insects: 'bug' }[name] || null; },
  async aliasSources(name) { return name === 'bug' ? ['insect', 'insects'] : []; },
};

describe('tag aliases across sources', () => {
  it('splits plain tags from metatags and keeps prefixes', () => {
    expect(splitQuery('-bug ~cat rating:g order:rank wing*')).toEqual([
      { token: '-bug', prefix: '-', name: 'bug' },
      { token: '~cat', prefix: '~', name: 'cat' },
      { token: 'rating:g', prefix: '', name: null },
      { token: 'order:rank', prefix: '', name: null },
      { token: 'wing*', prefix: '', name: null },
    ]);
  });

  it('keeps a tag the source already has', async () => {
    expect(await resolveTag('insect', gelbooru, dictionary)).toBe('insect');
  });

  it('maps the Danbooru name to the name the other source uses', async () => {
    expect(await resolveTag('bug', gelbooru, dictionary)).toBe('insect');
  });

  it('picks the alias with the most posts', async () => {
    const source = { baseUrl: 'x', counts: { insect: 10, insects: 900 }, async tagCount(n) { return this.counts[n] ?? 0; } };
    expect(await resolveTag('bug', source, dictionary)).toBe('insects');
  });

  it('keeps the tag when nothing better exists or the source cannot say', async () => {
    expect(await resolveTag('zzz', gelbooru, dictionary)).toBe('zzz');
    expect(await resolveTag('bug', { baseUrl: 'y', async tagCount() { return null; } }, dictionary)).toBe('bug');
  });

  it('rewrites a whole query, leaves metatags alone and never throws', async () => {
    const cache = new Map();
    expect(await resolveQuery('1girl -bug rating:g', gelbooru, dictionary, cache)).toBe('1girl -insect rating:g');
    const broken = { baseUrl: 'z', async tagCount() { throw new Error('offline'); } };
    expect(await resolveQuery('bug cat', broken, dictionary)).toBe('bug cat');
  });
});
