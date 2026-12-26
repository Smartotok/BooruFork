// "Реже": a liked tag stays liked, but no more than a few arts of one batch may carry it.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-tag-caps');
export const CAP_LEVELS = [
  { level: 1, label: 'не больше 3 из 10', max: 3, chance: 1 },
  { level: 2, label: 'не больше 1 из 10', max: 1, chance: 1 },
  { level: 3, label: 'совсем редко (1 из 20)', max: 1, chance: 0.5 },
];

export function loadCaps() {
  try { const o = JSON.parse(localStorage.getItem(KEY()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
export function saveCaps(caps) { try { localStorage.setItem(KEY(), JSON.stringify(caps)); } catch { /* ignore */ } }

/** off -> 1 -> 2 -> 3 -> off. Returns the new level (0 = off). */
export function cycleCap(tag) {
  const caps = loadCaps();
  const next = ((caps[tag] || 0) + 1) % (CAP_LEVELS.length + 1);
  if (next) caps[tag] = next; else delete caps[tag];
  saveCaps(caps);
  return next;
}

/** Drops the arts that go over a capped tag's limit for this batch (order kept). */
export function applyTagCaps(posts, caps = loadCaps(), rand = Math.random) {
  const tags = Object.keys(caps);
  if (!tags.length || !Array.isArray(posts)) return posts;
  const used = new Map();
  const dropped = new Set();
  for (const post of posts) {
    const own = new Set(String(post.tag_string || '').split(' '));
    for (const tag of tags) {
      if (!own.has(tag)) continue;
      const lv = CAP_LEVELS.find(l => l.level === caps[tag]);
      if (!lv) continue;
      const n = used.get(tag) || 0;
      if (n >= lv.max || (n === 0 && lv.chance < 1 && rand() > lv.chance)) { dropped.add(post); break; }
      used.set(tag, n + 1);
    }
  }
  return dropped.size ? posts.filter(p => !dropped.has(p)) : posts;
}

// Groups: several tags share one limit ("miku, luka, rin: no more than 1 of 10 together")
const GKEY = () => profileKey('booru-tag-groups');
export function loadGroups() {
  try { const l = JSON.parse(localStorage.getItem(GKEY()) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
}
export function saveGroups(list) { try { localStorage.setItem(GKEY(), JSON.stringify(list.slice(0, 20))); } catch { /* ignore */ } }

/** Pure: like applyTagCaps, but every group counts its tags together. */
export function applyGroupCaps(posts, groups = loadGroups(), rand = Math.random) {
  if (!groups.length || !Array.isArray(posts)) return posts;
  const used = new Map();
  const dropped = new Set();
  groups.forEach((g, gi) => {
    const lv = CAP_LEVELS.find(l => l.level === g.level);
    const tags = new Set(g.tags || []);
    if (!lv || !tags.size) return;
    for (const post of posts) {
      if (dropped.has(post)) continue;
      if (!String(post.tag_string || '').split(' ').some(t => tags.has(t))) continue;
      const n = used.get(gi) || 0;
      if (n >= lv.max || (n === 0 && lv.chance < 1 && rand() > lv.chance)) { dropped.add(post); continue; }
      used.set(gi, n + 1);
    }
  });
  return dropped.size ? posts.filter(p => !dropped.has(p)) : posts;
}
