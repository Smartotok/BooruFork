import { describe, it, expect } from 'vitest';
import { pickFresh } from '../src/services/aiTiles.js';

describe('pickFresh', () => {
  const mk = id => ({ id, source: 's', preview_file_url: 'x' });
  it('skips shown and viewed arts and duplicates', () => {
    const out = pickFresh([mk(1), mk(2), mk(2), mk(3), mk(4)], ['s|1'], ['s|3'], 5);
    expect(out.map(p => p.id)).toEqual([2, 4]);
  });
});
