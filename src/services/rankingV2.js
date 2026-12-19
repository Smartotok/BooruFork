/*
 * Ranking v2: a layer on top of the existing recommender, switchable from
 * Profile > Recommendations. It adds what the tag profile does not capture:
 *
 *  - Artist and character memory. Every like, favorite, long look or quick
 *    skip moves an affinity for the post's artists and characters (it fades
 *    over about a month), so an artist you keep stopping on rises and one
 *    you keep flicking past sinks.
 *  - Repeated skips. Three quick skips in a row of the same artist mute them
 *    for a few days, however good the tags look.
 *  - A little freshness and quality: newer posts and well-rated ones get a
 *    small lift, never enough to beat your taste.
 *
 * The signal for each interaction comes from signals.js (dwell time is
 * already measured against the user's own pace there).
 */
const DAY_MS = 86400000;
const AFFINITY_HALF_LIFE_DAYS = 30;
const SKIP_MUTE_DAYS = 3;
const SKIP_STREAK = 3;
const MAX_ENTITIES = 2000;
const SKIP_SIGNAL = -0.2; // interactionSignal() of a quick skip

const names = value => String(value || '').split(/\s+/).filter(Boolean);
const decay = (ms) => Math.pow(0.5, Math.max(0, ms) / (AFFINITY_HALF_LIFE_DAYS * DAY_MS));

export class EntityMemory {
  /** @param {{entities?: Object}} [snapshot] */
  constructor(snapshot) {
    // key ("a:name" artist, "c:name" character) -> { a: affinity, t: last update, s: skip streak, m: muted until }
    this.entities = new Map(Object.entries(snapshot?.entities || {}));
  }

  keys(post) {
    return [
      ...names(post?.tag_string_artist).map(n => `a:${n}`),
      ...names(post?.tag_string_character).map(n => `c:${n}`),
    ];
  }

  record(post, signal, now = Date.now()) {
    if (!post || !Number.isFinite(signal) || signal === 0) return;
    for (const key of this.keys(post)) {
      const entry = this.entities.get(key) || { a: 0, t: now, s: 0, m: 0 };
      entry.a = Math.max(-3, Math.min(3, entry.a * decay(now - entry.t) + signal));
      entry.t = now;
      if (key.startsWith('a:')) {
        if (signal <= SKIP_SIGNAL + 1e-9) {
          entry.s += 1;
          if (entry.s >= SKIP_STREAK) entry.m = now + SKIP_MUTE_DAYS * DAY_MS;
        } else if (signal > 0) {
          entry.s = 0;
          entry.m = 0;
        }
      }
      this.entities.set(key, entry);
    }
    if (this.entities.size > MAX_ENTITIES) this.prune(now);
  }

  prune(now = Date.now()) {
    const ranked = [...this.entities.entries()]
      .map(([key, e]) => [key, Math.abs(e.a * decay(now - e.t))])
      .sort((x, y) => y[1] - x[1])
      .slice(0, Math.floor(MAX_ENTITIES * 0.8));
    this.entities = new Map(ranked.map(([key]) => [key, this.entities.get(key)]));
  }

  /** Multiplier for a post, 0.35 .. 2.2 (1 = no opinion). */
  weight(post, now = Date.now()) {
    let weight = 1;
    let artist = 0, artistCount = 0, character = 0, characterCount = 0, muted = false;
    for (const key of this.keys(post)) {
      const entry = this.entities.get(key);
      if (!entry) continue;
      const affinity = entry.a * decay(now - entry.t);
      if (key.startsWith('a:')) { artist += affinity; artistCount++; if (entry.m > now) muted = true; }
      else { character += affinity; characterCount++; }
    }
    if (artistCount) weight *= 1 + 0.5 * Math.tanh(artist / artistCount / 1.5);
    if (characterCount) weight *= 1 + 0.25 * Math.tanh(character / characterCount / 2);
    if (muted) weight *= 0.7;

    // A little freshness: up to +8% for a brand-new post, fading over a year
    const created = Date.parse(post?.created_at || '');
    if (Number.isFinite(created)) {
      const ageDays = (now - created) / DAY_MS;
      if (ageDays >= 0 && ageDays < 365) weight *= 1 + 0.08 * (1 - ageDays / 365);
    }
    // A little quality: up to +8% for a well-rated post
    const score = Number(post?.score);
    if (Number.isFinite(score) && score > 0) weight *= 1 + 0.08 * Math.tanh(Math.log10(1 + score) / 1.5);

    return Math.max(0.35, Math.min(2.2, weight));
  }

  snapshot() {
    return { entities: Object.fromEntries(this.entities) };
  }
}
