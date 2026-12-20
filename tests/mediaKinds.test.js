import { describe, it, expect } from 'vitest';
import { normalizeMedia, mediaKind, postMatchesMedia, filetypeTerm } from '../src/services/mediaKinds';

describe('mediaKinds', () => {
  it('classifies posts', () => {
    expect(mediaKind({ file_ext: 'mp4' })).toBe('video');
    expect(mediaKind({ file_ext: 'gif' })).toBe('gif');
    expect(mediaKind({ file_ext: 'jpg' })).toBe('image');
  });
  it('old settings without gifs keep the old behaviour', () => {
    expect(normalizeMedia({ images: true, videos: true }).gifs).toBe(true);
    expect(normalizeMedia({ images: true, videos: false }).gifs).toBe(false);
    expect(normalizeMedia({ images: false, videos: true }).gifs).toBe(false);
  });
  it('nothing ticked means everything', () => {
    expect(normalizeMedia({ images: false, videos: false, gifs: false })).toEqual({ images: true, videos: true, gifs: true });
  });
  it('filters posts', () => {
    const m = { images: false, videos: false, gifs: true };
    expect(postMatchesMedia({ file_ext: 'gif' }, m)).toBe(true);
    expect(postMatchesMedia({ file_ext: 'png' }, m)).toBe(false);
    expect(postMatchesMedia({ file_ext: 'webm' }, m)).toBe(false);
  });
  it('builds the search term', () => {
    expect(filetypeTerm({ images: true, videos: true, gifs: true })).toBe('-filetype:swf');
    expect(filetypeTerm({ images: true, videos: false, gifs: false })).toBe('-filetype:mp4,webm,gif,zip,swf');
    expect(filetypeTerm({ images: true, videos: false, gifs: true })).toBe('-filetype:mp4,webm,zip,swf');
    expect(filetypeTerm({ images: false, videos: true, gifs: false })).toBe('filetype:mp4,webm,zip');
    expect(filetypeTerm({ images: false, videos: false, gifs: true })).toBe('filetype:gif');
    expect(filetypeTerm({ images: false, videos: true, gifs: true })).toBe('filetype:mp4,webm,zip,gif');
  });
});
