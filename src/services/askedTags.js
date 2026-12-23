// "Ask about tags": remembers which tags the AI has already asked about (per profile),
// so the same question is never repeated.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-ai-asked-tags');
const MAX = 500;
const COMMON = new Set(['1girl', '1boy', '2girls', 'solo', 'highres', 'absurdres', 'looking_at_viewer', 'simple_background', 'white_background', 'smile', 'blush', 'long_hair', 'short_hair', 'breasts', 'open_mouth', 'multiple_girls', 'commentary', 'commentary_request', 'translated', 'english_commentary', 'bad_id', 'bad_pixiv_id']);

export function loadAsked() {
  try { return JSON.parse(localStorage.getItem(KEY()) || '[]'); } catch { return []; }
}
export function markAsked(tags) {
  try { localStorage.setItem(KEY(), JSON.stringify([...new Set([...loadAsked(), ...tags])].slice(-MAX))); } catch { /* ignore */ }
}
export function clearAsked() { try { localStorage.removeItem(KEY()); } catch { /* ignore */ } }

/** Up to `count` tags of the post that were not asked about yet. `known` = tags the user already decided on. */
export function pickTagsToAsk(post, { asked = loadAsked(), known = [], count = 3 } = {}) {
  const done = new Set([...asked, ...known]);
  const raw = [post && post.tag_string_character, post && post.tag_string_copyright, post && post.tag_string_general, post && post.tag_string]
    .join(' ').split(/\s+/).filter(Boolean);
  const out = [];
  for (const t of raw) {
    if (COMMON.has(t) || done.has(t) || out.includes(t)) continue;
    out.push(t);
    if (out.length >= count) break;
  }
  return out;
}
