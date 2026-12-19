import { describe, it, expect } from 'vitest';
import { RecommendationWorkerCore } from '../src/workers/recommendation.worker.js';

describe('manualTagWeight', () => {
  const make = (likedTags, dislikedTags) => {
    const core = Object.create(RecommendationWorkerCore.prototype);
    core.likedTags = likedTags;
    core.dislikedTags = dislikedTags;
    return core;
  };

  it('leaves posts alone when no tags are set', () => {
    expect(make([], []).manualTagWeight({ tag_string: 'a b' })).toBe(1);
  });

  it('lifts posts with liked tags and lowers posts with disliked ones', () => {
    const core = make(['cat'], ['dog']);
    expect(core.manualTagWeight({ tag_string: 'cat sky' })).toBeCloseTo(1.5);
    expect(core.manualTagWeight({ tag_string: 'dog sky' })).toBeCloseTo(0.4);
    expect(core.manualTagWeight({ tag_string: 'cat dog' })).toBeCloseTo(0.6);
    expect(core.manualTagWeight({ tag_string: 'sky' })).toBe(1);
  });

  it('caps the lift at two liked tags', () => {
    const core = make(['a', 'b', 'c'], []);
    expect(core.manualTagWeight({ tag_string: 'a b c' })).toBeCloseTo(2.25);
  });
});
