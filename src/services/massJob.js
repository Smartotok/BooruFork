// Mass download jobs (Boorusama-style): tags, excluded tags, quality, skipping
// files that were already saved. Pure helpers plus small per-profile storage.
import { profileKey } from './profileKey.js';
import { contentKeys, excludeDuplicateContent } from './contentIdentity.js';
import { splitSearchTags, matchesLocalTags } from './tagLimit.js';

const DONE_KEY = () => profileKey('booru-mass-done');
const JOBS_KEY = () => profileKey('booru-mass-jobs');
export const LIMITS = [50, 100, 200, 500];
export const MAX_DONE = 5000;

export const postDoneKey = post => `${post.source}|${post.id}`;
const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } };

export const loadDone = () => new Set(read(DONE_KEY(), []));
export function addDone(keys) {
  const all = [...loadDone(), ...keys];
  write(DONE_KEY(), all.slice(-MAX_DONE));
}
export const loadJobs = () => { const j = read(JOBS_KEY(), []); return Array.isArray(j) ? j : []; };
export const saveJobs = jobs => write(JOBS_KEY(), jobs.slice(-20));

export const cleanTag = t => String(t || '').trim().toLowerCase().replace(/\s+/g, '_');

/** The post with the file the chosen quality asks for. */
export function withQuality(post, quality) {
  if (quality !== 'sample') return post;
  const url = post.large_file_url || post.sample_file_url || post.sample_url;
  return url && url !== post.file_url ? { ...post, file_url: url, file_ext: (url.split('?')[0].match(/\.(\w+)$/) || [])[1] || post.file_ext } : post;
}

/** Excluded tags go to the server when they fit; the rest are checked locally. */
export function jobQuery(job) {
  const tags = [...(job.tags || []).map(cleanTag), ...(job.exclude || []).map(t => `-${cleanTag(t)}`)].filter(t => t && t !== '-');
  return splitSearchTags(tags);
}

/** Keeps the posts that are new for this job: not excluded, not saved before, not a duplicate file. */
export function selectForJob(posts, job, done = new Set(), seen = new Set()) {
  const { local } = jobQuery(job);
  const base = (posts || []).filter(p => p && p.file_url && matchesLocalTags(p, local));
  const fresh = job.skipExisting === false ? base : base.filter(p => !done.has(postDoneKey(p)) && !contentKeys(p).some(k => done.has(k)));
  return excludeDuplicateContent(fresh, seen);
}

export const jobTitle = job => (job.tags || []).join(' ') || 'всё подряд';
