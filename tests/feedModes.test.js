import { describe, it, expect } from 'vitest';
import { modesOrDefault, snapshotMode, modePatch, nextMode } from '../src/services/feedModes.js';

describe('feedModes', () => {
  it('falls back to built-in modes', () => {
    expect(modesOrDefault([]).map(m => m.id)).toEqual(['normal', 'frozen', 'authors', 'ai']);
  });
  it('snapshots only mode keys, deep-copied', () => {
    const state = { ratings: ['general'], theme: 'x', whitelistTags: ['a'] };
    const snap = snapshotMode(state);
    expect(snap).toEqual({ ratings: ['general'], whitelistTags: ['a'] });
    snap.ratings.push('safe');
    expect(state.ratings).toEqual(['general']);
  });
  it('patch ignores unknown keys', () => {
    expect(modePatch({ settings: { freezeRecommendations: true, theme: 'x' } })).toEqual({ freezeRecommendations: true });
  });
  it('cycles to the next mode and wraps', () => {
    expect(nextMode([], 'normal').id).toBe('frozen');
    expect(nextMode([], 'ai').id).toBe('normal');
  });
});
