import { describe, it, expect } from 'vitest';
import { pickFresh } from '../src/services/aiTiles.js';

describe('pickFresh', () => {
  const mk = id => ({ id, source: 's', preview_file_url: 'x' });
  it('skips shown and viewed arts and duplicates', () => {
    const out = pickFresh([mk(1), mk(2), mk(2), mk(3), mk(4)], ['s|1'], ['s|3'], 5);
    expect(out.map(p => p.id)).toEqual([2, 4]);
  });
});

import { normalizeConfigAction, applyConfigActions } from '../src/services/aiSettings.js';
import { parseAiReply } from '../src/services/aiAssistant.js';

describe('ai settings', () => {
  it('validates settings and rules', () => {
    expect(normalizeConfigAction({ type: 'setSetting', key: 'hack', value: true })).toBeNull();
    expect(normalizeConfigAction({ type: 'setSetting', key: 'aiMode', value: 'on' })).toEqual({ type: 'setSetting', key: 'aiMode', value: true });
    expect(normalizeConfigAction({ type: 'addRule', kind: 'ifThen', a: 'Hatsune Miku' })).toBeNull();
    const r = parseAiReply('{"say":"ok","actions":[{"type":"addRule","kind":"ifThen","a":"hatsune_miku","b":"twintails"},{"type":"setSetting","key":"ratings","value":["general","bogus"]}]}');
    expect(r.actions.map(a => a.type)).toEqual(['addRule', 'setSetting']);
    const c = applyConfigActions(r.actions, []);
    expect(c.tagRules).toEqual([{ kind: 'ifThen', a: 'hatsune_miku', b: 'twintails' }]);
    expect(c.settingsPatch.ratings).toEqual(['general']);
  });
});

import { overflowKeys } from '../src/services/offlineCache.js';
describe('offline cache', () => {
  it('drops the oldest entries beyond the limit', () => {
    expect(overflowKeys([{ key: 'a', at: 1 }, { key: 'b', at: 3 }, { key: 'c', at: 2 }], 2)).toEqual(['a']);
  });
});

import { passesRules } from '../src/services/tagRules.js';
describe('tag rules with ~', () => {
  it('treats a~b as either tag', () => {
    const rules = [{ kind: 'ifThen', a: 'miku', b: 'twintails~long_hair' }];
    expect(passesRules(new Set(['miku', 'long_hair']), rules)).toBe(true);
    expect(passesRules(new Set(['miku', 'short_hair']), rules)).toBe(false);
    expect(passesRules(new Set(['rin']), rules)).toBe(true);
  });
});

import { parseSourcesFile } from '../src/services/sourcesFile.js';
describe('sources file', () => {
  it('parses saved sources and ignores broken data', () => {
    expect(parseSourcesFile('oops')).toBeNull();
    expect(parseSourcesFile('{"activeSources":[{"url":"https://a"},{"name":"x"}],"sourceConfigs":{"https://a":{"apiKey":"k"}}}'))
      .toEqual({ activeSources: [{ url: 'https://a' }], sourceConfigs: { 'https://a': { apiKey: 'k' } } });
  });
});

import { serializeSeen, parseSeen } from '../src/services/seenIds.js';
describe('seen ids', () => {
  it('stores ids compactly and reads them back', () => {
    const m = new Map([['https://danbooru.donmai.us', new Set(['36273638', '37388383'])]]);
    const text = serializeSeen(m);
    expect(text).toBe('{"https://danbooru.donmai.us":"36273638,37388383"}');
    expect([...parseSeen(text).get('https://danbooru.donmai.us')]).toEqual(['36273638', '37388383']);
  });
});

import { diagnoseSource } from '../src/services/sourceDiagnosis.js';
describe('source diagnosis', () => {
  it('classifies common failures', () => {
    expect(diagnoseSource({ message: 'x', online: false }).code).toBe('offline');
    expect(diagnoseSource({ message: 'HTTP 403 Forbidden' }).code).toBe('blocked');
    expect(diagnoseSource({ message: 'Request timed out' }).code).toBe('network');
    expect(diagnoseSource({ message: 'x', needsKey: true, hasKey: false }).code).toBe('nokey');
    expect(diagnoseSource({ message: 'Authentication failed' }).code).toBe('key');
  });
});

import { withWatchLater } from '../src/services/collections.js';
describe('watch later', () => {
  it('creates the collection once and never duplicates a post', () => {
    const post = { id: 5, source: 's' };
    const once = withWatchLater([], post);
    expect(once[0].name).toBe('Посмотреть позже');
    expect(once[0].posts).toHaveLength(1);
    expect(withWatchLater(once, post)[0].posts).toHaveLength(1);
  });
});

import { buildTasteReport } from '../src/services/tasteReport.js';
describe('taste report', () => {
  it('counts tags and artists from likes only for the positive side', () => {
    const now = new Date(2026, 11, 15).getTime();
    const rows = [
      { type: 'like', timestamp: now, metadata: { post: { tag_string_general: 'a b', tag_string_artist: 'x' } } },
      { type: 'favorite', timestamp: now, metadata: { post: { tag_string_general: 'a', tag_string_artist: 'x' } } },
      { type: 'dislike', timestamp: now, metadata: { post: { tag_string_general: 'c' } } },
    ];
    const r = buildTasteReport(rows, { now });
    expect(r.tags[0]).toEqual(['a', 2]);
    expect(r.artists[0]).toEqual(['x', 2]);
    expect(r.disliked[0]).toEqual(['c', 1]);
    expect(r.trend[r.trend.length - 1].count).toBe(2);
  });
});

import { modeForTime } from '../src/services/modeSchedule.js';
describe('mode schedule', () => {
  it('picks the slot for the time, including past midnight', () => {
    const slots = [{ from: '22:00', to: '06:00', modeId: 'night' }, { from: '09:00', to: '17:00', modeId: 'day' }];
    expect(modeForTime(slots, new Date(2026, 0, 1, 23, 30))).toBe('night');
    expect(modeForTime(slots, new Date(2026, 0, 1, 3, 0))).toBe('night');
    expect(modeForTime(slots, new Date(2026, 0, 1, 12, 0))).toBe('day');
    expect(modeForTime(slots, new Date(2026, 0, 1, 19, 0))).toBeNull();
  });
});

import { similarTags } from '../src/services/searchSession.js';
describe('similar search', () => {
  it('uses artist, characters and distinctive tags', () => {
    const t = similarTags({ tag_string_artist: 'kantoku', tag_string_character: 'a b c', tag_string_general: '1girl solo red_dress garden ribbon hat' });
    expect(t).toEqual(['kantoku', 'a', 'b', 'red_dress', 'garden', 'ribbon']);
  });
});

import { withSaved, withoutSaved } from '../src/services/savedSearches.js';
describe('saved searches', () => {
  it('normalizes, skips duplicates and removes', () => {
    const a = withSaved([], ' Hatsune_Miku,  blue_hair ');
    expect(a).toEqual([{ query: 'hatsune_miku blue_hair' }]);
    expect(withSaved(a, 'hatsune_miku blue_hair')).toHaveLength(1);
    expect(withoutSaved(a, 'hatsune_miku blue_hair')).toEqual([]);
  });
});

import { filterByTags } from '../src/services/offlineCache.js';
describe('offline filter', () => {
  it('keeps posts that carry every typed tag', () => {
    const posts = [{ id: 1, tag_string: 'a b' }, { id: 2, tag_string: 'a' }];
    expect(filterByTags(posts, 'a b').map(p => p.id)).toEqual([1]);
    expect(filterByTags(posts, '')).toHaveLength(2);
  });
});

import { countNew } from '../src/services/authorUpdates.js';
describe('author updates', () => {
  it('counts posts newer than the last seen id', () => {
    expect(countNew([{ id: 10 }, { id: 8 }, { id: 5 }], 7)).toMatchObject({ count: 2, newest: 10 });
    expect(countNew([{ id: 10 }], 0)).toMatchObject({ first: true, newest: 10 });
  });
});

import { isOverLimit } from '../src/services/aiAssistant.js';
describe('ai daily limit', () => {
  it('stops at the limit and ignores 0', () => {
    const now = Date.UTC(2026, 11, 22, 12);
    const d = new Date(now); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(isOverLimit({ [k]: { req: 5 } }, 5, now)).toBe(true);
    expect(isOverLimit({ [k]: { req: 4 } }, 5, now)).toBe(false);
    expect(isOverLimit({ [k]: { req: 99 } }, 0, now)).toBe(false);
  });
});

import { normalizeSetting } from '../src/services/aiSettings.js';
describe('ai settings extra', () => {
  it('clamps numbers and parses media lists', () => {
    expect(normalizeSetting('minScore', '5000').value).toBe(1000);
    expect(normalizeSetting('mediaType', 'images, gifs').value).toEqual(['images', 'gifs']);
    expect(normalizeSetting('mediaType', 'xx')).toBe(null);
  });
});

import { likedSimilarTags } from '../src/services/likedSimilar.js';
describe('likedSimilarTags', () => {
  it('returns tags that repeat in recent likes', () => {
    const mk = (t, g) => ({ type: 'like', timestamp: t, metadata: { post: { tag_string_general: g } } });
    expect(likedSimilarTags([mk(1, 'cat rain'), mk(2, 'cat sun'), mk(3, 'dog')])).toEqual(['cat']);
  });
});

import { splitSearchTags, matchesLocalTags } from '../src/services/tagLimit.js';
describe('tagLimit', () => {
  it('sends 3 tags and checks the rest locally', () => {
    const r = splitSearchTags(['a', 'b', 'c', 'd', '-e']);
    expect(r.server).toEqual(['a', 'b', 'c']);
    expect(r.local).toEqual(['d', '-e']);
    expect(matchesLocalTags({ tag_string: 'a b c d' }, r.local)).toBe(true);
    expect(matchesLocalTags({ tag_string: 'a b c d e' }, r.local)).toBe(false);
  });
});

import { interactionsFromBackup } from '../src/services/restoreInteractions.js';
describe('interactionsFromBackup', () => {
  it('collects interactions from all profiles', () => {
    const t = JSON.stringify({ profiles: [{ data: { interactions: [{ postId: 1, type: 'like' }] } }, { data: { interactions: [{ postId: 2, type: 'dislike' }] } }] });
    expect(interactionsFromBackup(t).length).toBe(2);
    expect(() => interactionsFromBackup('nope')).toThrow();
  });
});

import { buildCustomTheme } from '../src/services/ThemeService.js';
describe('buildCustomTheme', () => {
  it('survives broken colors', () => {
    const t = buildCustomTheme({ background: 'oops', surface: null, text: '', accent: 123, font: '' });
    expect(t.colors.black).toBe('#0b0b10');
    expect(t.colors.gray[800]).toBe('#17171f');
  });
});

import { backupAge } from '../src/services/errorLog.js';
describe('backupAge', () => {
  it('flags stale backups', () => {
    expect(backupAge(0).stale).toBe(true);
    expect(backupAge(Date.now() - 3600000 * 5).stale).toBe(false);
    expect(backupAge(Date.now() - 3600000 * 100).stale).toBe(true);
  });
});

import { weeklyTags } from '../src/services/tasteReport.js';
describe('weeklyTags', () => {
  it('groups likes by week', () => {
    const now = Date.now();
    const mk = (age, g) => ({ type: 'like', timestamp: now - age * 7 * 86400000 - 1000, metadata: { post: { tag_string_general: g } } });
    const w = weeklyTags([mk(0, 'cat dog'), mk(0, 'cat'), mk(1, 'sun')], { now });
    expect(w[0].count).toBe(2);
    expect(w[0].tags[0]).toBe('cat');
    expect(w[1].tags).toEqual(['sun']);
  });
});

import { describeTaste, ruPlural } from '../src/services/TasteNarrative.js';
describe('taste narrative ru', () => {
  it('plurals and short stories', () => {
    expect(ruPlural(1, 'арт', 'арта', 'артов')).toBe('арт');
    expect(ruPlural(3, 'арт', 'арта', 'артов')).toBe('арта');
    expect(ruPlural(12, 'арт', 'арта', 'артов')).toBe('артов');
    const r = describeTaste({ topByCategory: {}, engagement: { impressions: 3 }, rising: [], fading: [], newInterests: [], avoidedTags: [], baseRate: 0, deepDives: [] }, 'ru');
    expect(r.ready).toBe(false);
    expect(r.sections[0].title).toBe('Мы только знакомимся');
  });
});

import { pickTagsToAsk } from '../src/services/askedTags.js';
describe('pickTagsToAsk', () => {
  it('skips common and already asked tags', () => {
    const post = { tag_string_general: '1girl cat dog bird fish' };
    expect(pickTagsToAsk(post, { asked: ['cat'], count: 2 })).toEqual(['dog', 'bird']);
    expect(pickTagsToAsk(post, { asked: ['cat', 'dog', 'bird', 'fish'] })).toEqual([]);
  });
});

import { hasFavoriteTag, toggleFavoriteTag } from '../src/services/tagActions.js';
describe('favorite tags', () => {
  it('requires at least one favorite tag', () => {
    expect(hasFavoriteTag({ tag_string: 'a b' }, ['b', 'z'])).toBe(true);
    expect(hasFavoriteTag({ tag_string: 'a b' }, ['z'])).toBe(false);
    expect(hasFavoriteTag({ tag_string: 'a b' }, [])).toBe(true);
    expect(toggleFavoriteTag({ favoriteTags: ['a'] }, 'a').favoriteTags).toEqual([]);
  });
});

describe('loved arts', () => {
  it('describes remembered arts and parses lovePost', async () => {
    const { describeLoved } = await import('../src/services/lovedArts.js');
    const { parseAiReply, applyAiActions } = await import('../src/services/aiAssistant.js');
    expect(describeLoved([{ id: 5, artist: 'bob', tags: '1girl smile', note: 'очень' }])).toContain('#5 от bob');
    const r = parseAiReply('{"say":"ура","actions":[{"type":"lovePost"}]}');
    expect(r.actions[0].type).toBe('lovePost');
    expect(applyAiActions({}, r.actions).lovePost).toBe(true);
  });
});

describe('media frames', () => {
  it('spreads frame moments across a clip', async () => {
    const { frameTimes } = await import('../src/services/mediaFrames.js');
    expect(frameTimes(8, 4)).toEqual([1, 3, 5, 7]);
    expect(frameTimes(0)).toEqual([0]);
  });
});

describe('quiet hours and mass download', () => {
  it('knows the night window, also across midnight', async () => {
    const { isQuietNow } = await import('../src/services/quietHours.js');
    const cfg = { enabled: true, from: '23:00', to: '07:00' };
    expect(isQuietNow(cfg, new Date(2026, 0, 1, 23, 30))).toBe(true);
    expect(isQuietNow(cfg, new Date(2026, 0, 1, 3, 0))).toBe(true);
    expect(isQuietNow(cfg, new Date(2026, 0, 1, 12, 0))).toBe(false);
    expect(isQuietNow({ ...cfg, enabled: false }, new Date(2026, 0, 1, 3, 0))).toBe(false);
  });
  it('a failing file does not stop the queue', async () => {
    const { runQueue } = await import('../src/services/massDownload.js');
    const r = await runQueue([1, 2, 3, 4], async n => (n === 2 ? { ok: false, error: 'x' } : { ok: true }));
    expect(r).toMatchObject({ done: 3, failed: 1 });
  });
});

describe('mass download job', () => {
  it('skips saved and excluded arts', async () => {
    const { selectForJob, withQuality, jobQuery } = await import('../src/services/massJob.js');
    const posts = [
      { id: 1, source: 's', file_url: 'a', tag_string: 'cat' },
      { id: 2, source: 's', file_url: 'b', tag_string: 'cat dog' },
      { id: 3, source: 's', file_url: 'c', tag_string: 'cat' },
    ];
    const job = { tags: ['cat'], exclude: ['dog'], skipExisting: true };
    expect(jobQuery(job).server).toEqual(['cat', '-dog']);
    const got = selectForJob(posts, { ...job, tags: ['a', 'b', 'cat'] }, new Set(['s|3']));
    expect(got.map(p => p.id)).toEqual([1]);
    expect(withQuality({ file_url: 'o', sample_file_url: 'x.jpg' }, 'original').file_url).toBe('o');
  });
});

describe('pixiv pages', () => {
  it('reads page addresses', async () => {
    const { extractPixivPages } = await import('../src/services/pixivUtil.js');
    const json = { error: false, body: [{ urls: { regular: 'r1', original: 'o1' } }, { urls: { small: 's2' } }, {}] };
    expect(extractPixivPages(json).map(p => p.url)).toEqual(['r1', 's2']);
    expect(extractPixivPages({ error: true, body: [] })).toEqual([]);
  });
});

describe('likes journal', () => {
  it('keeps marks and history and turns them back into rows', async () => {
    const { buildJournal, rowsFromJournal } = await import('../src/services/likesJournal.js');
    const rows = [
      { type: 'like', value: 1, timestamp: 5, metadata: { post: { id: 7, source: 's', tag_string: 'a b', file_url: 'u', junk: 'x' } } },
      { type: 'like', value: 0, metadata: { post: { id: 8, source: 's' } } },
      { type: 'view', value: 1, metadata: { post: { id: 9, source: 's' } } },
    ];
    const j = buildJournal(rows, { 's|7': { lastViewed: 9, data: { id: 7, source: 's' } } }, { id: 'p' });
    expect(j.marks).toHaveLength(1);
    expect(j.marks[0].post.junk).toBeUndefined();
    expect(j.history[0].key).toBe('s|7');
    expect(rowsFromJournal(j)[0]).toMatchObject({ postId: 7, type: 'like', source: 's' });
  });
});

describe('gesture actions', () => {
  it('falls back to defaults for unknown values', async () => {
    const { actionFor } = await import('../src/services/gestureActions.js');
    expect(actionFor({ doubleTap: 'favorite' }, 'doubleTap')).toBe('favorite');
    expect(actionFor({ doubleTap: 'bogus' }, 'doubleTap')).toBe('like');
    expect(actionFor(undefined, 'swipeLeft')).toBe('dislike');
    expect(actionFor({ longPress: 'none' }, 'longPress')).toBe('none');
  });
});

describe('tag translation', () => {
  it('reads the translate answer and builds plain tags', async () => {
    const { parseTranslation, asTag, isForeign } = await import('../src/services/tagTranslate.js');
    const json = [[['blue hair\n', '青い髪\n'], ['Genshin Impact', '原神']]];
    expect(parseTranslation(json, 2)).toEqual(['blue hair', 'Genshin Impact']);
    expect(parseTranslation(json, 3)).toBeNull();
    expect(asTag('Genshin Impact!')).toBe('genshin_impact!');
    expect(asTag('青い')).toBe('');
    expect(isForeign('原神')).toBe(true);
    expect(isForeign('blue_hair')).toBe(false);
  });
});

import { EVENT_FOR_ACTION as EFA, GESTURE_ACTIONS as GA } from '../src/services/gestureActions.js';
describe('gesture actions', () => {
  it('every emitting action has an event', () => {
    for (const id of ['menu', 'ai', 'later', 'hideAuthor']) {
      expect(GA.some(a => a.id === id)).toBe(true);
      expect(EFA[id]).toMatch(/^post-/);
    }
  });
});

import { actionFor as af } from '../src/services/gestureActions.js';
describe('grid long press', () => {
  it('defaults to select and accepts actions', () => {
    expect(af({}, 'gridLongPress')).toBe('select');
    expect(af({ gridLongPress: 'download' }, 'gridLongPress')).toBe('download');
  });
});

import { isDue } from '../src/services/aiTasteNote.js';
describe('taste note timing', () => {
  it('is due only after the interval and when on', () => {
    const now = 10 * 86400000;
    expect(isDue(0, 0, now)).toBe(false);
    expect(isDue(3, now - 2 * 86400000, now)).toBe(false);
    expect(isDue(3, now - 4 * 86400000, now)).toBe(true);
  });
});

import { areaOf } from '../src/services/uiVersion.js';
describe('ui areas', () => {
  it('splits profile pages from the feed', () => {
    expect(areaOf('/profile/settings')).toBe('profile');
    expect(areaOf('/likes')).toBe('profile');
    expect(areaOf('/')).toBe('feed');
    expect(areaOf('/view/search')).toBe('feed');
  });
});

import { applyAiActions as applyAi, parseAiReply as parseAi } from '../src/services/aiAssistant.js';
describe('AI tag cleanup', () => {
  it('forgets tags and unblocks', () => {
    const prefs = { likedTags: ['a', 'b'], dislikedTags: ['c'], boostedTags: ['a'], favoriteArtists: ['a'] };
    const r = applyAi(prefs, [{ type: 'forget', tag: 'a' }, { type: 'unblock', tag: 'x' }], ['x', 'y']);
    expect(r.prefs.likedTags).toEqual(['b']);
    expect(r.prefs.boostedTags).toEqual([]);
    expect(r.prefs.favoriteArtists).toEqual([]);
    expect(r.blacklist).toEqual(['y']);
    expect(r.unblock).toEqual(['x']);
    expect(parseAi('{"say":"ok","actions":[{"type":"forget","tag":"Blue Hair"}]}').actions[0].tag).toBe('blue_hair');
  });
});

import { spreadRuns } from '../src/services/Diversity.js';
import { slotCounts, noveltyShares } from '../src/services/feedNovelty.js';
describe('feed mix', () => {
  it('spreads artist runs and counts slots', () => {
    const list = ['a', 'a', 'a', 'b', 'a'].map((x, i) => ({ k: x, i }));
    const out = spreadRuns(list, p => p.k, 2);
    expect(out).toHaveLength(5);
    expect(out.slice(0, 3).map(p => p.k)).not.toEqual(['a', 'a', 'a']);
    expect(slotCounts(10, noveltyShares('balanced'))).toEqual({ explore: 2, wildcard: 1 });
  });
});

import { noveltyShares as ns, setCustom as sc, setNoveltyId as sn } from '../src/services/feedNovelty.js';
describe('custom percents', () => {
  it('reads own percents', () => {
    globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
    sc(30, 15); sn('custom');
    expect(ns('custom')).toEqual({ explore: 0.3, wildcard: 0.15 });
  });
});

import { normalizeConfigAction as nca, applyConfigActions as aca } from '../src/services/aiSettings.js';
describe('AI app commands', () => {
  it('accepts allowed commands and rejects others', () => {
    expect(nca({ type: 'command', name: 'navigate', value: 'settings' }).value).toBe('settings');
    expect(nca({ type: 'command', name: 'navigate', value: 'evil' })).toBe(null);
    expect(nca({ type: 'command', name: 'wipeData' })).toBe(null);
    expect(nca({ type: 'command', name: 'gesture', key: 'doubleTap', value: 'ai' }).value).toBe('ai');
    expect(aca([nca({ type: 'command', name: 'novelty', value: 'new' })]).commands).toHaveLength(1);
  });
});

import { aiEntriesSince, revertedAll } from '../src/services/changeLog.js';
describe('undo AI changes', () => {
  it('reverts only recent AI entries', () => {
    const log = [
      { t: 100, list: 'likedTags', tag: 'a', op: 'add', src: 'ИИ' },
      { t: 100, list: 'likedTags', tag: 'b', op: 'add', src: 'меню' },
      { t: 1, list: 'likedTags', tag: 'c', op: 'add', src: 'ИИ' },
    ];
    const es = aiEntriesSince(log, 50);
    expect(es).toHaveLength(1);
    expect(revertedAll({ likedTags: ['a', 'b'] }, es).likedTags).toEqual(['b']);
    expect(revertedAll({ likedTags: ['b'] }, es)).toBe(null);
  });
});

import { stripSecrets, mergeKeepingSecrets } from '../src/services/settingsBackup.js';
describe('settings backup secrets', () => {
  it('strips and keeps keys', () => {
    const s = { a: 1, customSources: [{ url: 'u', apiKey: 'K', userId: '7' }] };
    expect(stripSecrets(s).customSources[0]).toEqual({ url: 'u', userId: '7' });
    expect(mergeKeepingSecrets(s, stripSecrets(s)).customSources[0].apiKey).toBe('K');
  });
});

import { isNearDuplicate, dropNearDuplicates } from '../src/services/nearDuplicates.js';
describe('near duplicates', () => {
  const g = 'a b c d e f g h i j';
  const mk = (id, general, artist = 'x', character = 'c') => ({ id, tag_string_artist: artist, tag_string_character: character, tag_string_general: general });
  it('catches versions of one art but not different arts', () => {
    expect(isNearDuplicate(mk(1, g), mk(2, g + ' k'))).toBe(true);
    expect(isNearDuplicate(mk(1, g), mk(2, 'q w e r t y u i o p'))).toBe(false);
    expect(isNearDuplicate(mk(1, g), mk(2, g, 'other'))).toBe(false);
    expect(dropNearDuplicates([mk(1, g), mk(2, g + ' k'), mk(3, 'q w e r t y u i o p')])).toHaveLength(2);
  });
});

import { passesRules as pr, describeRule as dr, isValidRule as ivr } from '../src/services/tagRules.js';
describe('wider tag rules', () => {
  const tags = new Set(['a', 'b', 'c']);
  it('supports and / or groups and minOf', () => {
    expect(pr(tags, [{ kind: 'skip', a: 'a+b' }])).toBe(false);
    expect(pr(tags, [{ kind: 'skip', a: 'a+z' }])).toBe(true);
    expect(pr(tags, [{ kind: 'only', a: 'z+y~c' }])).toBe(true);
    expect(pr(tags, [{ kind: 'minOf', a: 'a~b~z', b: '2' }])).toBe(true);
    expect(pr(tags, [{ kind: 'minOf', a: 'a~z~y', b: '2' }])).toBe(false);
    expect(ivr({ kind: 'minOf', a: 'a', b: '0' })).toBe(false);
    expect(dr({ kind: 'skip', a: 'a+b~c' })).toBe('Пропускать «a + b или c»');
  });
});

import { keyOfRow } from '../src/services/ratedKeys.js';
describe('rated keys', () => {
  it('builds source-scoped keys', () => {
    expect(keyOfRow({ source: 'danbooru', postId: 5 })).toBe('danbooru|5');
    expect(keyOfRow({ postId: 5 })).toBe('5');
  });
});

import { parseAiReply as par } from '../src/services/aiAssistant.js';
describe('cut-off AI replies', () => {
  it('keeps the text and whole actions of a truncated reply', () => {
    const r = par('{"say":"Привет, \\"мир\\"","actions":[{"type":"more","tag":"slime"},{"type":"like","tag":"stomach_bulge"},{"type":"like","tag":"b');
    expect(r.say).toBe('Привет, "мир"');
    expect(r.actions.map(a => a.tag)).toEqual(['slime', 'stomach_bulge']);
  });
});

import { isNearDuplicate as nd } from '../src/services/nearDuplicates.js';
describe('same art is not a duplicate of itself', () => {
  it('ignores copies with the same id', () => {
    const g = 'a b c d e f g h';
    const mk = id => ({ id, source: 's', tag_string_artist: 'x', tag_string_character: 'c', tag_string_general: g });
    expect(nd(mk(1), mk(1))).toBe(false);
    expect(nd(mk(1), mk(2))).toBe(true);
  });
});

import { t as tr, saveCustomNames as scn } from '../src/i18n/index.js';
describe('own names', () => {
  it('renames a label', () => {
    const store = {};
    globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
    scn({ Feed: 'Мои арты', Лента: 'Мои арты' });
    expect(tr('Лента')).toBe('Мои арты');
    scn({});
    expect(tr('Лента')).not.toBe('Мои арты');
  });
});

describe('AI hub', () => {
  it('route exists', async () => {
    const src = (await import('node:fs')).readFileSync('src/router/index.js', 'utf8');
    expect(src).toContain("'/profile/ai'");
  });
});

describe('AI tag translation', () => {
  it('switch is off by default and can be turned on', async () => {
    const m = await import('../src/services/tagTranslate.js');
    expect(m.aiTranslateEnabled()).toBe(false);
    m.setAiTranslateEnabled(true);
    expect(m.aiTranslateEnabled()).toBe(true);
    m.setAiTranslateEnabled(false);
  });
});

describe('tag caps', () => {
  it('limits a capped tag per batch', async () => {
    const { applyTagCaps } = await import('../src/services/tagCaps.js');
    const posts = Array.from({ length: 6 }, (_, i) => ({ id: i, tag_string: i < 5 ? 'miku a' : 'b' }));
    expect(applyTagCaps(posts, { miku: 2 }).length).toBe(2);
    expect(applyTagCaps(posts, { miku: 1 }).filter(p => p.tag_string.includes('miku')).length).toBe(3);
  });
});

describe('tag conflicts', () => {
  it('finds tags in both lists', async () => {
    const { findConflicts } = await import('../src/services/tagConflicts.js');
    expect(findConflicts(['a', 'b'], ['b', 'c'])).toEqual(['b']);
  });
});

describe('post notes', () => {
  it('saves and clears a note', async () => {
    const { setPostNote, getPostNote } = await import('../src/services/postNotes.js');
    const post = { id: 7, source: 'x' };
    setPostNote(post, ' hi ');
    expect(getPostNote(post)).toBe('hi');
    setPostNote(post, '');
    expect(getPostNote(post)).toBe('');
  });
});

describe('public mode', () => {
  it('switches to general and back', async () => {
    const { nextRatings, publicModeOn } = await import('../src/services/publicMode.js');
    expect(nextRatings(['general', 'explicit'])).toEqual(['general']);
    expect(publicModeOn()).toBe(true);
    expect(nextRatings(['general'])).toEqual(['general', 'explicit']);
    expect(publicModeOn()).toBe(false);
  });
});

describe('groups, smart merge, compare', () => {
  it('group cap counts tags together', async () => {
    const { applyGroupCaps } = await import('../src/services/tagCaps.js');
    const posts = [{ tag_string: 'a' }, { tag_string: 'b' }, { tag_string: 'a b' }, { tag_string: 'c' }];
    expect(applyGroupCaps(posts, [{ tags: ['a', 'b'], level: 2 }]).length).toBe(2);
  });
  it('smart merge adds only new arts', async () => {
    const { mergeFresh } = await import('../src/services/smartCollections.js');
    const r = mergeFresh({ posts: [{ id: 1, source: 's' }] }, [{ id: 1, source: 's' }, { id: 2, source: 's' }]);
    expect(r._added).toBe(1);
  });
  it('compare splits tags', async () => {
    const { compareTags } = await import('../src/services/compare.js');
    expect(compareTags({ tag_string: 'a b' }, { tag_string: 'b c' })).toEqual({ both: ['b'], onlyA: ['a'], onlyB: ['c'] });
  });
});

describe('chat art thumbs', () => {
  it('keeps only web thumbnails in the saved chat', async () => {
    localStorage.setItem('x', '1');
    const { saveChat, loadChat } = await import('../src/services/aiAssistant.js');
    saveChat([{ role: 'user', text: 'a', art: 'https://x/y.jpg' }, { role: 'user', text: 'b', art: 'data:image/jpeg;base64,AAA' }]);
    const l = loadChat();
    expect(l[0].art || '').toBe('https://x/y.jpg');
    expect(l[1].art || '').toBe('');
  });
});

describe('ai show arts', () => {
  it('parses the show field', async () => {
    const { parseAiReply } = await import('../src/services/aiAssistant.js');
    const r = parseAiReply('{"say":"держи","actions":[],"show":[{"tags":"cat animated extra more","n":9}]}');
    expect(r.show).toEqual([{ tags: 'cat animated extra more', n: 3 }]);
  });
});

describe('ai ui presets', () => {
  it('saves a preset and applies the built-in RP one', async () => {
    const m = await import('../src/services/aiUi.js');
    expect(m.savePreset('мой', { hidden: ['tiles'], role: 'x', memory: 20 }, true)).toBe(true);
    expect(m.savePreset('Обычный', {}, false)).toBe(false);
    const ui = m.applyPreset('Отыгрыш (РП)');
    expect(ui.memory).toBe(30);
    expect(m.isHidden(ui, 'tiles')).toBe(true);
  });
});

describe('rp card', () => {
  it('builds the role from the card and the free text', async () => {
    const { buildRole } = await import('../src/services/aiUi.js');
    const r = buildRole({ card: { name: 'Лайм', look: '', character: 'дерзкая' }, role: 'Всегда шути' });
    expect(r).toContain('Имя персонажа: Лайм');
    expect(r).toContain('Характер: дерзкая');
    expect(r).toContain('Всегда шути');
  });
  it('parses scene and options', async () => {
    const { parseAiReply } = await import('../src/services/aiAssistant.js');
    const r = parseAiReply('{"say":"а","actions":[],"scene":"В лесу","options":["Идти","Ждать","x","y"]}');
    expect(r.scene).toBe('В лесу');
    expect(r.options.length).toBe(3);
  });
});

describe('rp limits', () => {
  it('puts the limits into the role', async () => {
    const { buildRole } = await import('../src/services/aiUi.js');
    expect(buildRole({ card: { limits: 'без жестокости' }, role: '' })).toContain('ГРАНИЦЫ');
  });
});

describe('rp characters', () => {
  it('keeps a separate scene per character', async () => {
    globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
    const m = await import('../src/services/aiChars.js');
    const { loadScene, saveScene } = await import('../src/services/aiUi.js');
    const a = m.addChar('Аня');
    saveScene('сцена Ани');
    const b = m.addChar('Боря');
    expect(loadScene()).toBe('');
    m.switchChar(a.id);
    expect(loadScene()).toBe('сцена Ани');
    expect(b.name).toBe('Боря');
  });
});

describe('ai search and hints', () => {
  it('parses search tags and next hints', async () => {
    const { parseAiReply } = await import('../src/services/aiAssistant.js');
    const r = parseAiReply('{"say":"ok","search":"Rain  night neon","next":["ещё такие","скрыть тег","a","b"]}');
    expect(r.search).toBe('rain night neon');
    expect(r.next.length).toBe(3);
  });
});

describe('scan downloads names', () => {
  it('parses site, id, md5 and tag words', async () => {
    const { parseName } = await import('../src/services/scanDownloads.js');
    expect(parseName('danbooru_1234567.jpg')).toMatchObject({ site: 'danbooru', id: '1234567' });
    expect(parseName('d41d8cd98f00b204e9800998ecf8427e.png').md5).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(parseName('hatsune_miku_vocaloid.jpg').words.length).toBeGreaterThan(0);
  });
});

describe('ai chain', () => {
  it('normalizes site roots and orders the chain', async () => {
    const m = await import('../src/services/aiChain.js');
    expect(m.normalizeUrl('https://bazaarlink.ai/api/v1')).toBe('https://bazaarlink.ai/api/v1/chat/completions');
    expect(m.normalizeUrl('https://tokenharbor.ai/v1/chat/completions')).toBe('https://tokenharbor.ai/v1/chat/completions');
    expect(m.baseOf('https://x.ai/v1/chat/completions/')).toBe('https://x.ai/v1');
    const cfg = { key: 'a', url: 'u1', backup: { key: 'b', url: 'u2' }, extras: [{ key: 'c', url: 'u3' }, { key: '', url: 'u4' }] };
    expect(m.chainOf(cfg).map(e => e.key)).toEqual(['a', 'b', 'c']);
    expect(m.vendorOf({ model: 'deepseek/deepseek-flash-free' })).toBe('deepseek');
  });
});

describe('favorite share', () => {
  it('holds extra posts of a capped author back', async () => {
    const { applyShares } = await import('../src/services/favoriteShare.js');
    const posts = Array.from({ length: 10 }, (_, i) => ({ id: i, tag_string_artist: i < 5 ? 'bob' : 'amy', tag_string: '' }));
    const out = applyShares(posts, { artists: { bob: 20 }, tags: {} });
    expect(out.filter(p => p.tag_string_artist === 'bob').length).toBeLessThanOrEqual(2);
    expect(out.length).toBeGreaterThanOrEqual(5);
  });
});

describe('feed buttons layout', () => {
  it('pins, adds and removes buttons', async () => {
    const m = await import('../src/services/feedButtons.js');
    let l = m.setPos({ pos: {}, custom: [] }, 'like', 50, 120);
    expect(l.pos.like.y).toBe(96);
    expect(m.pinStyle(l, 'like').position).toBe('fixed');
    l = m.addCustom(l, { label: 'Скачать', icon: '⬇', action: 'download' });
    const id = l.custom[0].id;
    l = m.removeCustom(l, id);
    expect(l.custom.length).toBe(0);
  });
});
