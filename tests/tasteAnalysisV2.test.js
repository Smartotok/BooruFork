import { describe, it, expect } from 'vitest';
import { tasteBreadth, analyzeTasteV2 } from '../src/services/TasteAnalysisV2';

describe('analytics v2', () => {
  it('breadth is 1 for an even spread and low for one dominant tag', () => {
    const even = [{ score: 1 }, { score: 1 }, { score: 1 }, { score: 1 }];
    const lopsided = [{ score: 10 }, { score: 0.1 }, { score: 0.1 }, { score: 0.1 }];
    expect(tasteBreadth(even)).toBeCloseTo(1, 5);
    expect(tasteBreadth(lopsided)).toBeLessThan(0.4);
    expect(tasteBreadth([{ score: 1 }])).toBeNull();
  });

  it('copes with no data', () => {
    const r = analyzeTasteV2([], { tags: new Map(), liked: [], graph: { nodes: [], edges: [] } });
    expect(r.total).toBe(0);
    expect(r.days).toHaveLength(14);
    expect(r.ratings).toEqual([]);
  });

  it('groups seen posts by rating and media kind', () => {
    const now = Date.now();
    const ev = (id, rating, ext, value) => ({
      timestamp: now - 1000, type: 'like', value: 1, metadata: { engagement: value, post: { id, source: 'danbooru', rating, file_ext: ext } },
    });
    const r = analyzeTasteV2([ev(1, 's', 'jpg'), ev(2, 's', 'gif'), ev(3, 'g', 'mp4')], { tags: new Map(), liked: [], graph: { nodes: [], edges: [] } }, { now });
    const byKey = Object.fromEntries(r.ratings.map(x => [x.key, x.seen]));
    expect(byKey.sensitive).toBe(2);
    expect(r.media.map(x => x.key).sort()).toEqual(['gif', 'image', 'video']);
  });
});
