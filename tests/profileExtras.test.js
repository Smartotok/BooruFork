import { describe, it, expect, beforeEach } from 'vitest';
import { collectExtras, applyExtras, EXTRA_KEYS } from '../src/services/ProfileService.js';

const makeStorage = () => {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
};

describe('profile export extras', () => {
  beforeEach(() => { globalThis.localStorage = makeStorage(); });

  it('collects the language and Danbooru name that are set', () => {
    localStorage.setItem('booruramen.language', 'ru');
    expect(collectExtras()).toEqual({ 'booruramen.language': 'ru' });
  });

  it('restores them on a fresh install', () => {
    applyExtras({ 'booruramen.language': 'en', 'booruramen.danbooruProfileName': 'someone' });
    expect(localStorage.getItem('booruramen.language')).toBe('en');
    expect(localStorage.getItem('booruramen.danbooruProfileName')).toBe('someone');
  });

  it('never overwrites what the user already chose here', () => {
    localStorage.setItem('booruramen.language', 'ru');
    applyExtras({ 'booruramen.language': 'en' });
    expect(localStorage.getItem('booruramen.language')).toBe('ru');
  });

  it('ignores unknown keys and bad input', () => {
    applyExtras({ evil: 'x', 'booruramen.language': 42 });
    applyExtras(null);
    expect(localStorage.getItem('evil')).toBeNull();
    expect(localStorage.getItem('booruramen.language')).toBeNull();
    expect(EXTRA_KEYS).toContain('booruramen.language');
  });
});
