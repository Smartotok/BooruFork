// Start-up order, most important first: the sources, then what the user likes and dislikes
// (the profile the feed ranks with), then the blacklist and the list of arts already rated.
// Each step is started right away, so by the time the feed asks, the data is ready.
import BooruService from './BooruService.js';
import RecommendationSystem from './RecommendationSystem.js';
import { useSettingsStore } from '../stores/settings';

export async function warmUp() {
  const steps = [
    () => BooruService.initialize(),
    () => RecommendationSystem.callWorker('refreshUserProfile'),
    async () => { await useSettingsStore().initialize(); await RecommendationSystem.loadTagRules(); },
  ];
  for (const step of steps) { try { await step(); } catch { /* the feed will retry its own way */ } }
}
