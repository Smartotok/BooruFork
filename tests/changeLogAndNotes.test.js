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

import { toggleFavoriteArtist, ARTIST_ACTION } from '../src/services/tagActions.js';
import { parseTasteReply, pickForAnalysis, pickAiQueries, pickMixed } from '../src/services/aiTaste.js';
import { DEFAULT_MODES } from '../src/services/feedModes.js';

describe('favorite artist from the round menu', () => {
  it('toggles', () => {
    expect(toggleFavoriteArtist({ favoriteArtists: ['a'] }, 'b')).toEqual({ favoriteArtists: ['a', 'b'], added: true });
    expect(toggleFavoriteArtist({ favoriteArtists: ['a', 'b'] }, 'b')).toEqual({ favoriteArtists: ['a'], added: false });
    expect(ARTIST_ACTION.id).toBe('favoriteArtist');
  });
});

describe('ai taste', () => {
  it('cleans model queries to 1-2 valid tags', () => {
    const r = parseTasteReply('```json\n{"summary":"s","queries":["Blue_Hair 1girl solo","rating:safe","blue_hair 1girl","night_sky"]}\n```');
    expect(r.queries).toEqual(['blue_hair 1girl', 'night_sky']);
    expect(r.summary).toBe('s');
    expect(parseTasteReply('нет json').queries).toEqual([]);
  });
  it('picks newest distinct still liked posts', () => {
    const mk = (id, t, ext = 'jpg', v = 1) => ({ value: v, timestamp: t, metadata: { post: { id, source: 's', file_ext: ext, sample_url: 'u' + id } } });
    const got = pickForAnalysis([mk(1, 1), mk(2, 3), mk(3, 2, 'mp4'), mk(2, 4), mk(4, 5, 'png', -1), mk(5, 0)], 3);
    expect(got.map(p => p.id)).toEqual([2, 1, 5]);
  });
  it('walks through queries three at a time', () => {
    const a = pickAiQueries(['a', 'b', 'c', 'd'], 0);
    expect(a.picked).toEqual(['a', 'b', 'c']);
    expect(pickAiQueries(['a', 'b', 'c', 'd'], a.cursor).picked).toEqual(['d', 'a', 'b']);
  });
  it('has a built-in AI mode', () => {
    expect(DEFAULT_MODES.find(m => m.id === 'ai').settings.aiMode).toBe(true);
  });
});

describe('ai taste: favorites and style', () => {
  it('mixes favorites and likes, favorites first, no repeats', () => {
    const mk = (id, t) => ({ value: 1, timestamp: t, metadata: { post: { id, source: 's', file_ext: 'jpg', sample_url: 'u' + id } } });
    const got = pickMixed([mk(1, 9), mk(2, 8), mk(3, 7)], [mk(10, 5), mk(1, 4)], 4);
    expect(got.map(p => p.id)).toEqual([10, 1, 2, 3]);
  });
  it('adds style and similar artists as queries', () => {
    const r = parseTasteReply('{"summary":"s","style":"мягкая акварель","queries":["flat_color"],"artists":["Some Artist","flat_color"]}');
    expect(r.style).toBe('мягкая акварель');
    expect(r.artists).toEqual(['some_artist', 'flat_color']);
    expect(r.queries).toEqual(['flat_color', 'some_artist']);
  });
});

import { findGistId, isSyncDue, SYNC_INTERVAL_MS, GIST_FILE, GIST_DESCRIPTION } from '../src/services/cloudSync.js';
describe('cloud sync', () => {
  it('finds our gist and decides when a sync is due', () => {
    const list = [{ id: 'x', description: 'other', files: {} }, { id: 'ok', description: GIST_DESCRIPTION, files: { [GIST_FILE]: {} } }];
    expect(findGistId(list)).toBe('ok');
    expect(findGistId([])).toBe('');
    const now = 10 * SYNC_INTERVAL_MS;
    expect(isSyncDue({ enabled: true, token: 't', last: now - SYNC_INTERVAL_MS }, now)).toBe(true);
    expect(isSyncDue({ enabled: true, token: 't', last: now - 5 }, now)).toBe(false);
    expect(isSyncDue({ enabled: true, token: '', last: 0 }, now)).toBe(false);
  });
});

import { affordableTokens, creditsMessage } from '../src/services/aiAssistant.js';
import { postFileInfo } from '../src/services/downloadPost.js';
describe('402 and download names', () => {
  it('reads the affordable token count', () => {
    expect(affordableTokens('This request requires more credits, or fewer max_tokens. You requested up to 700 tokens, but can only afford 312.')).toBe(312);
    expect(affordableTokens('nope')).toBe(0);
    expect(creditsMessage('can only afford 50')).toContain('50');
  });
  it('builds a file name and mime for a post', () => {
    const i = postFileInfo({ id: 7, file_url: 'https://cdn.example.com/x/abc.png?x=1', source: 'https://danbooru.donmai.us' });
    expect(i.name).toBe('danbooru_7.png');
    expect(i.mime).toBe('image/png');
    expect(postFileInfo({ id: 1 })).toBeNull();
  });
});

import { parseDislikeReply, compareCandidates } from '../src/services/aiTaste.js';
import { choosePicks, dayKeyOf } from '../src/services/dailyPicks.js';
describe('dislike question, compare, daily picks', () => {
  it('parses dislike options', () => {
    const r = parseDislikeReply('{"question":"Что не так?","options":[{"tag":"Blue Hair","label":"Волосы"},{"tag":"bad!","label":"x"},{"tag":"blue_hair","label":"дубль"}]}');
    expect(r.question).toBe('Что не так?');
    expect(r.options).toEqual([{ tag: 'blue_hair', label: 'Волосы' }]);
    expect(parseDislikeReply('текст').options).toEqual([]);
  });
  it('compare candidates skip the open art', () => {
    const mk = (id, t) => ({ value: 1, timestamp: t, metadata: { post: { id, source: 's', file_ext: 'jpg', sample_url: 'u' + id } } });
    const got = compareCandidates([mk(1, 3), mk(2, 2), mk(3, 1)], [], 's|1', 5);
    expect(got.map(p => p.id)).toEqual([2, 3]);
  });
  it('chooses only posts with pictures and builds day keys', () => {
    expect(choosePicks([{ id: 1 }, { id: 2, sample_url: 'u' }, { id: 3, preview_file_url: 'p' }], 5).map(p => p.id)).toEqual([2, 3]);
    expect(dayKeyOf(new Date(2026, 11, 21, 12).getTime())).toBe('2026-12-21');
  });
});
