import { describe, it, expect } from 'vitest';
import { parsePixivQuery, masterUrl, normalizePixivItem, extractPixivItems, mapPixivRating } from '../src/services/pixivUtil.js';
import { needsRefererProxy, refererForMediaUrl } from '../src/services/mediaUrl.js';

const THUMB = 'https://i.pximg.net/c/250x250_80_a2/img-master/img/2023/05/01/12/00/00/109876543_p0_square1200.jpg';

describe('pixiv query', () => {
  it('turns feed tags into search words', () => {
    expect(parsePixivQuery('1girl long_hair -rating:e order:rank score:>10').word).toBe('1girl long hair');
  });
  it('keeps exclusions', () => {
    expect(parsePixivQuery('cat -dog').word).toBe('cat -dog');
  });
  it('picks the content mode from ratings and login', () => {
    expect(parsePixivQuery('x rating:g', true).mode).toBe('safe');
    expect(parsePixivQuery('x rating:e', true).mode).toBe('r18');
    expect(parsePixivQuery('x rating:e', false).mode).toBe('safe');
    expect(parsePixivQuery('x', true).mode).toBe('all');
    expect(parsePixivQuery('x', false).mode).toBe('safe');
  });
});

describe('pixiv posts', () => {
  it('derives the large image from the thumbnail', () => {
    expect(masterUrl(THUMB)).toBe('https://i.pximg.net/img-master/img/2023/05/01/12/00/00/109876543_p0_master1200.jpg');
    expect(masterUrl('')).toBe('');
  });
  it('maps ratings', () => {
    expect(mapPixivRating({ xRestrict: 0, sanityLevel: 2 })).toBe('g');
    expect(mapPixivRating({ xRestrict: 0, sanityLevel: 4 })).toBe('s');
    expect(mapPixivRating({ xRestrict: 1 })).toBe('e');
  });
  it('normalizes a search result', () => {
    const post = normalizePixivItem({
      id: '109876543', title: 'T', url: THUMB, tags: ['original', 'blue sky'], userName: 'Some Artist',
      width: 1000, height: 1500, pageCount: 3, xRestrict: 0, sanityLevel: 2, createDate: '2023-05-01T12:00:00+09:00',
    });
    expect(post.id).toBe(109876543);
    expect(post.tag_string).toBe('original blue_sky');
    expect(post.tag_string_artist).toBe('Some_Artist');
    expect(post.file_url).toContain('master1200');
    expect(post.preview_file_url).toBe(THUMB);
    expect(post.source).toBe('https://www.pixiv.net');
    expect(post.post_url).toBe('https://www.pixiv.net/artworks/109876543');
    expect(post.tag_string_meta).toBe('3_pages');
  });
  it('reads the result list and skips ads and errors', () => {
    const ok = { error: false, body: { illust: { data: [{ id: '1', url: THUMB }, { id: '2', url: THUMB, isAdContainer: true }, { id: '3' }] } } };
    expect(extractPixivItems(ok).map(i => i.id)).toEqual(['1']);
    expect(extractPixivItems({ error: true, body: [] })).toEqual([]);
    expect(extractPixivItems(null)).toEqual([]);
  });
});

describe('pixiv images', () => {
  it('are fetched with a pixiv.net referer', () => {
    expect(needsRefererProxy('https://i.pximg.net/img-master/x.jpg')).toBe(true);
    expect(refererForMediaUrl('https://i.pximg.net/img-master/x.jpg')).toBe('https://www.pixiv.net/');
  });
});
