// The same "what to hide" rules for the tile screens (tag search, For You):
// media type, blacklist, already-rated arts and the minimum score.
import StorageService from './StorageService';
import RecommendationSystem from './RecommendationSystem';
import { postMatchesMedia } from './mediaKinds';

export async function filterBrowsePosts(posts, { hideChildren = false } = {}) {
  let settings = {};
  try { settings = ((await StorageService.loadAppSettings()) || {}).settings || {}; } catch { /* defaults */ }
  await RecommendationSystem.loadRatedKeys();
  const blocked = settings.blacklistPaused ? [] : (settings.blacklistTags || []);
  const min = RecommendationSystem.minScore || 0;
  return (posts || []).filter(p => {
    if (!p || !p.id) return false;
    if (settings.mediaType && !postMatchesMedia(p, settings.mediaType)) return false;
    if (blocked.length && String(p.tag_string || '').split(' ').some(t => blocked.includes(t))) return false;
    if (RecommendationSystem.isRated(p)) return false;
    if (min > 0 && Number.isFinite(Number(p.score)) && Number(p.score) < min) return false;
    if (hideChildren && p.parent_id) return false;
    return true;
  });
}
