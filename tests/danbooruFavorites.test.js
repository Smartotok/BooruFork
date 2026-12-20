import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls = [];
let reply = () => ({ ok: true, status: 200, json: async () => [] });
vi.mock('../src/services/httpClient.js', () => ({
  httpFetch: vi.fn(async (url, options = {}) => { calls.push({ url: String(url), method: options.method || 'GET' }); return reply(); }),
  httpError: vi.fn(async () => new Error('already favorited')),
  POST_REQUEST_TIMEOUT_MS: 1000,
}));

const { DanbooruAdapter } = await import('../src/services/BooruAdapters.js');

describe('Danbooru favorites', () => {
  beforeEach(() => { calls.length = 0; reply = () => ({ ok: true, status: 200, json: async () => [] }); });

  it('adds and removes favorites with the saved login', async () => {
    const adapter = new DanbooruAdapter('https://danbooru.donmai.us', { userId: 'me', apiKey: 'key' });
    await adapter.addFavorite(42);
    await adapter.removeFavorite(42);
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toContain('/favorites.json?post_id=42');
    expect(calls[0].url).toContain('login=me');
    expect(calls[1].method).toBe('DELETE');
    expect(calls[1].url).toContain('/favorites/42.json');
  });

  it('treats "already favorited" as success', async () => {
    reply = () => ({ ok: false, status: 422 });
    const adapter = new DanbooruAdapter('https://danbooru.donmai.us', { userId: 'me', apiKey: 'key' });
    await expect(adapter.addFavorite(42)).resolves.toBeUndefined();
  });

  it('refuses to write without a login', async () => {
    const adapter = new DanbooruAdapter('https://danbooru.donmai.us', {});
    await expect(adapter.addFavorite(42)).rejects.toThrow(/вход/i);
    expect(await adapter.isFavorited(42)).toBeNull();
    expect(calls.length).toBe(0);
  });

  it('reads whether a post is already a favorite', async () => {
    reply = () => ({ ok: true, status: 200, json: async () => [{ id: 1 }] });
    const adapter = new DanbooruAdapter('https://danbooru.donmai.us', { userId: 'me', apiKey: 'key' });
    expect(await adapter.isFavorited(42)).toBe(true);
    reply = () => ({ ok: true, status: 200, json: async () => [] });
    expect(await adapter.isFavorited(42)).toBe(false);
  });
});

describe('Danbooru post votes', () => {
  it('upvotes, downvotes and takes a vote back', async () => {
    calls.length = 0;
    const adapter = new DanbooruAdapter('https://danbooru.donmai.us', { userId: 'me', apiKey: 'key' });
    await adapter.votePost(7, 1);
    await adapter.votePost(7, -1);
    await adapter.unvotePost(7);
    expect(calls[0]).toMatchObject({ method: 'POST' });
    expect(calls[0].url).toContain('/posts/7/votes.json?score=1');
    expect(calls[1].url).toContain('score=-1');
    expect(calls[2]).toMatchObject({ method: 'DELETE' });
    expect(calls[2].url).toContain('/posts/7/votes.json');
  });
});
