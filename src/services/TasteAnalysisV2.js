// Analytics v2: extra readings on top of the taste analysis. Pure functions
// over the same impressions, so they can be switched off without side effects.
import { buildImpressions, POSITIVE } from './TasteAnalysis.js';
import { mediaKind } from './mediaKinds.js';

const DAY = 24 * 60 * 60 * 1000;
const RATING_NAMES = { g: 'general', s: 'sensitive', q: 'questionable', e: 'explicit' };

function group(impressions, keyOf) {
  const map = new Map();
  for (const impression of impressions) {
    const key = keyOf(impression);
    if (!key) continue;
    const row = map.get(key) || { key, seen: 0, positives: 0 };
    row.seen++;
    if (impression.best >= POSITIVE) row.positives++;
    map.set(key, row);
  }
  return [...map.values()]
    .map(row => ({ ...row, rate: row.seen ? row.positives / row.seen : 0 }))
    .sort((a, b) => b.seen - a.seen);
}

/** 0..1: how widely the liked tags spread (1 = many interests, 0 = one). */
export function tasteBreadth(liked, top = 20) {
  const scores = (liked || []).slice(0, top).map(entry => Math.max(0, entry.score)).filter(Boolean);
  if (scores.length < 2) return null;
  const total = scores.reduce((a, b) => a + b, 0);
  const entropy = -scores.reduce((sum, s) => sum + (s / total) * Math.log(s / total), 0);
  return entropy / Math.log(scores.length);
}

export function analyzeTasteV2(interactions, analysis, { now = Date.now() } = {}) {
  const impressions = buildImpressions(interactions || []);

  const ratings = group(impressions, i => RATING_NAMES[i.post.rating] || null);
  const sources = group(impressions, i => i.post.source || 'unknown');
  const media = group(impressions, i => mediaKind(i.post));

  // Last 14 days, oldest first
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  const days = [];
  for (let d = 13; d >= 0; d--) {
    const from = startOfToday.getTime() - d * DAY;
    const inDay = impressions.filter(i => i.timestamp >= from && i.timestamp < from + DAY);
    days.push({ from, seen: inDay.length, positives: inDay.filter(i => i.best >= POSITIVE).length });
  }

  // Which weekday has the most engaged posts
  const weekdays = new Array(7).fill(0);
  for (const i of impressions) if (i.best >= POSITIVE) weekdays[new Date(i.timestamp).getDay()]++;

  // Tags that did well on few looks: worth showing more of
  const explore = [...(analysis?.tags?.values?.() || [])]
    .filter(e => e.impressions >= 3 && e.impressions <= 8 && e.lift >= 1.4 && e.positives >= 2 && e.category !== 'meta')
    .sort((a, b) => b.lift - a.lift)
    .slice(0, 8);

  // Pairs of tags enjoyed together (from the tag map)
  const graph = analysis?.graph;
  const pairs = graph
    ? [...graph.edges].sort((a, b) => b.weight - a.weight).slice(0, 5)
        .map(edge => ({ a: graph.nodes[edge.source].tag, b: graph.nodes[edge.target].tag, weight: edge.weight }))
    : [];

  return {
    ratings, sources, media, days, weekdays, explore, pairs,
    breadth: tasteBreadth(analysis?.liked),
    total: impressions.length,
  };
}
