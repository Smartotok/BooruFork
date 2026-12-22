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
