import { describe, it, expect } from 'vitest';
import { diversify, ARTIST_WINDOW, CHARACTER_MAX } from '../src/services/Diversity.js';


describe('one art per artist in any window of posts', () => {
  it('never puts the same artist twice within the window when others exist', () => {
    // One author dominates the top scores
    const scored = [];
    for (let i = 0; i < 3; i++) scored.push({ post: { id: 'a' + i, tag_string_artist: 'big' }, score: 1 - i * 0.001 });
    for (let i = 0; i < 30; i++) scored.push({ post: { id: 'o' + i, tag_string_artist: 'other' + i }, score: 0.5 - i * 0.001 });
    const out = diversify(scored, []).map(s => s.post);
    for (let i = 0; i < out.length; i++) {
      const mine = out[i].tag_string_artist;
      for (let j = Math.max(0, i - ARTIST_WINDOW + 1); j < i; j++) {
        if (out[j].tag_string_artist === mine) throw new Error(`artist ${mine} repeats at ${j} and ${i}`);
      }
    }
    expect(out.length).toBe(33);
  });

  it('keeps the author of the previous posts out of the next ones', () => {
    const context = [{ tag_string_artist: 'x' }, { tag_string_artist: 'y' }];
    const scored = [{ post: { id: 1, tag_string_artist: 'x' }, score: 1 }, { post: { id: 2, tag_string_artist: 'z' }, score: 0.1 }];
    const out = diversify(scored, context).map(s => s.post.id);
    expect(out[0]).toBe(2);
  });

  it('allows at most CHARACTER_MAX arts of one character in any window', () => {
    const scored = [];
    for (let i = 0; i < 12; i++) scored.push({ post: { id: 'k' + i, tag_string_artist: 'a' + i, tag_string_character: 'kafka' }, score: 1 - i * 0.001 });
    for (let i = 0; i < 30; i++) scored.push({ post: { id: 'o' + i, tag_string_artist: 'b' + i, tag_string_character: 'other' + i }, score: 0.5 - i * 0.001 });
    const out = diversify(scored, []).map(s => s.post);
    for (let i = 0; i < out.length; i++) {
      const mine = out[i].tag_string_character;
      if (!mine.startsWith('kafka')) continue;
      let count = 0;
      for (let j = Math.max(0, i - ARTIST_WINDOW + 1); j <= i; j++) if (out[j].tag_string_character === mine) count++;
      if (count > CHARACTER_MAX) throw new Error(`character ${mine} appears ${count} times in window ending at ${i}`);
    }
  });
});
