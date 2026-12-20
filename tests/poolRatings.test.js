import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/services/httpClient.js', () => ({ httpFetch: vi.fn(), httpError: vi.fn() }));
import { poolRatingCodes, DanbooruAdapter } from '../src/services/BooruAdapters';

describe('pool rating filter', () => {
  it('maps setting names to Danbooru rating codes', () => {
    expect(poolRatingCodes(['general'])).toBe('g');
    expect(poolRatingCodes(['general', 'sensitive'])).toBe('g,s');
    expect(poolRatingCodes(['s'])).toBe('s');
  });
  it('does not filter when every rating or none is chosen', () => {
    expect(poolRatingCodes(['general', 'sensitive', 'questionable', 'explicit'])).toBe('');
    expect(poolRatingCodes([])).toBe('');
  });
  it('asks Danbooru for pools whose posts match the ratings, and falls back if refused', async () => {
    const a = new DanbooruAdapter({ url: 'https://danbooru.donmai.us' });
    const calls = [];
    a.apiJson = vi.fn(async (path, params) => {
      calls.push(params);
      if (params['search[post_tags_match]']) throw new Error('HTTP 422');
      return [{ id: 1 }];
    });
    const pools = await a.listPools({ ratings: ['sensitive'] });
    expect(calls[0]['search[post_tags_match]']).toBe('rating:s');
    expect(calls[1]['search[post_tags_match]']).toBeUndefined();
    expect(pools).toEqual([{ id: 1 }]);
  });
});

describe('pools by tag', () => {
  it('asks for pools whose posts match a tag and the ratings, biggest first', async () => {
    const a = new DanbooruAdapter({ url: 'https://danbooru.donmai.us' });
    const calls = [];
    a.apiJson = vi.fn(async (path, params) => { calls.push(params); return [{ id: 7 }]; });
    const pools = await a.listPools({ tagMatch: 'kantoku', ratings: ['general', 'sensitive'] });
    expect(calls[0]['search[post_tags_match]']).toBe('kantoku rating:g,s');
    expect(calls[0]['search[order]']).toBe('post_count');
    expect(pools).toEqual([{ id: 7 }]);
  });
});
