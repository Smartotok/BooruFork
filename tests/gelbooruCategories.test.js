import { describe, it, expect, vi, beforeEach } from 'vitest';

const stored = new Map();
let danbooruReply;
const urls = [];
vi.mock('../src/services/GelbooruTagCache.js', () => ({
  gelbooruTagCache: {
    getUncachedTags: tags => tags.filter(tag => !stored.has(tag)),
    setCategory: (name, category) => { stored.set(name, category); },
    categorizeTags: () => ({ general: [], artist: [], copyright: [], character: [], meta: [] }),
  },
}));
vi.mock('../src/services/httpClient.js', () => ({
  httpFetch: vi.fn(async url => {
    urls.push(String(url));
    // Gelbooru's own tag API refuses without a login
    if (!String(url).includes('danbooru.donmai.us')) return { ok: false, status: 401, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => danbooruReply };
  }),
  httpError: vi.fn(),
  POST_REQUEST_TIMEOUT_MS: 1000,
}));

const { GelbooruAdapter } = await import('../src/services/BooruAdapters.js');

describe('Gelbooru tag categories', () => {
  beforeEach(() => { stored.clear(); urls.length = 0; });

  it('falls back to Danbooru when the Gelbooru tag API refuses', async () => {
    danbooruReply = [
      { name: 'rias_gremory', category: 4 },
      { name: 'high_school_dxd', category: 3 },
      { name: 'highres', category: 5 },
    ];
    const adapter = new GelbooruAdapter('https://gelbooru.com', {});
    adapter.throttle = async () => {};
    await adapter.fetchTagCategories(['rias_gremory', 'high_school_dxd', 'highres', 'sex']);
    expect(stored.get('rias_gremory')).toBe(4);
    expect(stored.get('high_school_dxd')).toBe(3);
    expect(stored.get('highres')).toBe(5);
    // unknown to Danbooru: not cached as general, retried later
    expect(stored.has('sex')).toBe(false);
    expect(adapter.failedTagLookups.has('sex')).toBe(true);
    expect(urls.some(u => u.includes('danbooru.donmai.us/tags.json'))).toBe(true);
  });
});
