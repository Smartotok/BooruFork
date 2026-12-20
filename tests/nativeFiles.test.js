import { describe, it, expect, afterEach } from 'vitest';
import { saveTextFile, pickTextFile, hasNativeFiles } from '../src/services/nativeFiles';

describe('nativeFiles', () => {
  afterEach(() => { delete globalThis.window; });

  it('saves through the Android shell when present', async () => {
    const calls = [];
    globalThis.window = { BooruNative: { saveTextFile: (n, t) => { calls.push([n, t]); return 'ok:Download/BooruRamen/x.json'; } } };
    expect(hasNativeFiles()).toBe(true);
    expect(await saveTextFile('x.json', '{}')).toEqual({ ok: true, method: 'native', where: 'Download/BooruRamen/x.json' });
    expect(calls).toEqual([['x.json', '{}']]);
  });

  it('gets the picked text back from the shell', async () => {
    globalThis.window = { BooruNative: { pickJsonFile: () => setTimeout(() => globalThis.window.__booruNativePicked('{"a":1}'), 0) } };
    expect(await pickTextFile()).toBe('{"a":1}');
  });

  it('a cancelled pick gives null, no picker rejects', async () => {
    globalThis.window = { BooruNative: { pickJsonFile: () => setTimeout(() => globalThis.window.__booruNativePicked(null), 0) } };
    expect(await pickTextFile()).toBeNull();
    globalThis.window = {};
    await expect(pickTextFile()).rejects.toThrow('picker unavailable');
  });
});
