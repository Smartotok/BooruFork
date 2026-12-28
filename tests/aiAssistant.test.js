import { describe, it, expect } from 'vitest';
import { parseAiReply, applyAiActions } from '../src/services/aiAssistant.js';

describe('aiAssistant', () => {
  it('parses a JSON reply wrapped in chatter and drops unknown actions', () => {
    const r = parseAiReply('Вот:\n```json\n{"say":"ok","actions":[{"type":"more","tag":"Blue Hair"},{"type":"nuke","tag":"x"},{"type":"ratePost","value":-1}],"ask":[{"tag":"solo","explain":"один персонаж"}]}\n```');
    expect(r.say).toBe('ok');
    expect(r.actions).toEqual([{ type: 'more', tag: 'blue_hair', value: 1 }, { type: 'ratePost', tag: '', value: -1 }]);
    expect(r.ask[0].tag).toBe('solo');
  });
  it('falls back to plain text', () => {
    expect(parseAiReply('просто текст').actions).toEqual([]);
  });
  it('applies tag actions, blocks, artists and post rating', () => {
    const res = applyAiActions({ likedTags: ['a'], dislikedTags: [] }, [
      { type: 'more', tag: 'b' }, { type: 'block', tag: 'c' }, { type: 'favoriteArtist', tag: 'zed' }, { type: 'ratePost', tag: '', value: 1 },
    ], []);
    expect(res.prefs.likedTags).toContain('b');
    expect(res.prefs.boostedTags).toContain('b');
    expect(res.blacklist).toEqual(['c']);
    // The AI never adds authors to favourites by itself
    expect(res.prefs.favoriteArtists || []).not.toContain('zed');
    expect(res.ratePost).toBe(1);
  });
});

import { describeMarks } from '../src/services/aiAssistant.js';
describe('describeMarks', () => {
  it('lists marks with positions', () => {
    const t = describeMarks([{ x: 0.5, y: 0.25, v: 1 }, { x: 0.1, y: 0.9, v: -1 }]);
    expect(t).toContain('1. нравится (50% слева, 25% сверху)');
    expect(t).toContain('2. не нравится');
    expect(describeMarks([])).toBe('');
  });
});
