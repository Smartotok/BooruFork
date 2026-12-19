import { describe, it, expect } from 'vitest';
import { EntityMemory } from '../src/services/rankingV2.js';

const post = (artist, extra = {}) => ({ tag_string_artist: artist, tag_string_character: '', ...extra });
const NOW = Date.UTC(2026, 11, 1);

describe('ranking v2 entity memory', () => {
  it('has no opinion about unknown artists', () => {
    expect(new EntityMemory().weight(post('nobody'), NOW)).toBeCloseTo(1);
  });

  it('raises artists the user likes and lowers ones they dislike', () => {
    const memory = new EntityMemory();
    memory.record(post('fan_fave'), 1, NOW);
    memory.record(post('fan_fave'), 0.6, NOW);
    memory.record(post('meh'), -1, NOW);
    expect(memory.weight(post('fan_fave'), NOW)).toBeGreaterThan(1.3);
    expect(memory.weight(post('meh'), NOW)).toBeLessThan(0.8);
  });

  it('mutes an artist after three quick skips, then lets them back', () => {
    const memory = new EntityMemory();
    for (let i = 0; i < 3; i++) memory.record(post('flicked'), -0.2, NOW);
    const muted = memory.weight(post('flicked'), NOW);
    const later = memory.weight(post('flicked'), NOW + 5 * 86400000);
    expect(muted).toBeLessThan(0.7);
    expect(later).toBeGreaterThan(muted);
  });

  it('fades affinity over time', () => {
    const memory = new EntityMemory();
    memory.record(post('old_love'), 1, NOW);
    const fresh = memory.weight(post('old_love'), NOW);
    const later = memory.weight(post('old_love'), NOW + 120 * 86400000);
    expect(later).toBeLessThan(fresh);
    expect(later).toBeLessThan(1.05);
  });

  it('gives newer and better-rated posts a small lift and stays within bounds', () => {
    const memory = new EntityMemory();
    const fresh = memory.weight(post('x', { created_at: new Date(NOW - 86400000).toISOString(), score: 500 }), NOW);
    const stale = memory.weight(post('x', { created_at: new Date(NOW - 800 * 86400000).toISOString(), score: 0 }), NOW);
    expect(fresh).toBeGreaterThan(stale);
    expect(fresh).toBeLessThan(1.2);
    for (let i = 0; i < 50; i++) memory.record(post('god'), 1, NOW);
    expect(memory.weight(post('god'), NOW)).toBeLessThanOrEqual(2.2);
  });

  it('round-trips through a snapshot', () => {
    const memory = new EntityMemory();
    memory.record(post('keep'), 1, NOW);
    const copy = new EntityMemory(JSON.parse(JSON.stringify(memory.snapshot())));
    expect(copy.weight(post('keep'), NOW)).toBeCloseTo(memory.weight(post('keep'), NOW));
  });
});
