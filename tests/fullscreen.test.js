import { describe, it, expect, afterEach } from 'vitest';
import { setSystemFullscreen } from '../src/services/fullscreen';

describe('setSystemFullscreen', () => {
  afterEach(() => { delete globalThis.window; delete globalThis.document; });

  it('uses the native bridge when the Android shell provides it', () => {
    const calls = [];
    globalThis.window = { BooruNative: { setFullscreen: (v) => calls.push(v) } };
    expect(setSystemFullscreen(true)).toBe(true);
    expect(setSystemFullscreen(false)).toBe(true);
    expect(calls).toEqual([true, false]);
  });

  it('falls back to the web Fullscreen API', () => {
    let asked = 0;
    globalThis.window = {};
    globalThis.document = { documentElement: { requestFullscreen: () => { asked++; return Promise.resolve(); } } };
    expect(setSystemFullscreen(true)).toBe(true);
    expect(asked).toBe(1);
  });

  it('never throws without a window', () => {
    expect(setSystemFullscreen(true)).toBe(false);
  });
});
