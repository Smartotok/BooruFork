import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/services/ProfileService.js', () => ({ getActiveProfile: () => ({ id: 't' }), dumpAllProfiles: async () => ({}) }));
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
