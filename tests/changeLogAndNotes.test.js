import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/services/ProfileService.js', async (orig) => ({ ...(await orig()), getActiveProfile: () => ({ id: 't' }) }));
import { diffLists, revertedList, describeEntry } from '../src/services/changeLog.js';
import { tasteSummary } from '../src/services/aiAssistant.js';
import { isBackupDue, backupFileName, BACKUP_INTERVAL_MS } from '../src/services/autoBackup.js';
import { parseAiReply } from '../src/services/aiAssistant.js';

describe('changeLog', () => {
  it('diffs only lists that are part of the write', () => {
    const e = diffLists({ likedTags: ['a', 'b'], dislikedTags: ['x'] }, { likedTags: ['b', 'c'] }, 'ИИ', 5);
    expect(e).toEqual([
      { t: 5, list: 'likedTags', tag: 'c', op: 'add', src: 'ИИ' },
      { t: 5, list: 'likedTags', tag: 'a', op: 'remove', src: 'ИИ' },
    ]);
  });
  it('reverts adds and removes, and skips no-ops', () => {
    expect(revertedList({ likedTags: ['a', 'c'] }, { list: 'likedTags', tag: 'c', op: 'add' })).toEqual(['a']);
    expect(revertedList({ likedTags: ['a'] }, { list: 'likedTags', tag: 'a', op: 'remove' })).toBeNull();
    expect(revertedList({ likedTags: [] }, { list: 'likedTags', tag: 'a', op: 'remove' })).toEqual(['a']);
  });
  it('describes an entry', () => {
    expect(describeEntry({ tag: 'blue_hair', op: 'add', list: 'likedTags' })).toBe('«blue hair» добавлен в «Нравится»');
  });
});

describe('ai notes and taste', () => {
  it('parses remember notes', () => {
    expect(parseAiReply('{"say":"ok","remember":["люблю пастель"," "]}').remember).toEqual(['люблю пастель']);
  });
  it('summarizes taste', () => {
    const t = tasteSummary({ likedTags: ['a'], favoriteArtists: ['z'] }, ['top1']);
    expect(t).toContain('Нравится: a');
    expect(t).toContain('Любимые авторы: z');
    expect(t).toContain('top1');
    expect(tasteSummary({}, [])).toContain('Пока нет');
  });
});

describe('autoBackup', () => {
  it('is due after a day and respects the switch', () => {
    const now = 10 * BACKUP_INTERVAL_MS;
    expect(isBackupDue({ enabled: true, last: now - BACKUP_INTERVAL_MS }, now)).toBe(true);
    expect(isBackupDue({ enabled: true, last: now - 1000 }, now)).toBe(false);
    expect(isBackupDue({ enabled: false, last: 0 }, now)).toBe(false);
    expect(backupFileName(Date.UTC(2026, 11, 21))).toBe('Boorufork-backup-2026-12-21.json');
  });
});

import { addUsage, usageTotals } from '../src/services/aiAssistant.js';
import { withCreated, withToggled, hasPost, withoutCollection } from '../src/services/collections.js';
import { passesRules } from '../src/services/tagRules.js';

describe('collections', () => {
  it('creates, toggles posts and deletes', () => {
    let list = withCreated([], ' Обои ', '🖼️', 'c1');
    expect(list[0].name).toBe('Обои');
    const post = { id: 5, source: 'https://x.test' };
    list = withToggled(list, 'c1', post);
    expect(hasPost(list[0], post)).toBe(true);
    list = withToggled(list, 'c1', post);
    expect(list[0].posts).toEqual([]);
    expect(withoutCollection(list, 'c1')).toEqual([]);
    expect(withCreated([], '  ')).toEqual([]);
  });
});

describe('rules: both tags', () => {
  it('skips only when both tags are present', () => {
    const rules = [{ kind: 'both', a: 'a', b: 'b' }];
    expect(passesRules(new Set(['a']), rules)).toBe(true);
    expect(passesRules(new Set(['a', 'b']), rules)).toBe(false);
  });
});

describe('usage totals', () => {
  it('sums day and month', () => {
    const all = { '2026-12-20': { req: 2, inp: 100, out: 50 }, '2026-12-21': { req: 1, inp: 10, out: 5 }, '2026-11-30': { req: 9, inp: 9, out: 9 } };
    const t = usageTotals(all, Date.parse('2026-12-21T10:00:00Z'));
    expect(t.today).toEqual({ req: 1, inp: 10, out: 5 });
    expect(t.month).toEqual({ req: 3, inp: 110, out: 55 });
    expect(typeof addUsage).toBe('function');
  });
});

import { describeMarks } from '../src/services/aiAssistant.js';
describe('pencil marks', () => {
  it('describes strokes by their area', () => {
    const t = describeMarks([{ v: -1, pts: [[0.1, 0.2], [0.3, 0.6]] }]);
    expect(t).toContain('не нравится');
    expect(t).toContain('от 10% до 30% по ширине');
    expect(t).toContain('от 20% до 60% по высоте');
  });
});
