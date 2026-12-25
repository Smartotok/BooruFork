// Start-up order, most important first: the sources, then what the user likes and dislikes
// (the profile the feed ranks with), then the blacklist and the list of arts already rated.
// Each step is started right away, so by the time the feed asks, the data is ready.
import BooruService from './BooruService.js';
import RecommendationSystem from './RecommendationSystem.js';
import { recordPerf } from './errorLog.js';
import { useSettingsStore } from '../stores/settings';

export async function warmUp() {
  const steps = [
    () => BooruService.initialize(),
    () => RecommendationSystem.callWorker('refreshUserProfile'),
    async () => { await useSettingsStore().initialize(); await RecommendationSystem.loadTagRules(); },
  ];
  const names = ['источники', 'профиль вкусов', 'чёрный список и правила'];
  for (const [i, step] of steps.entries()) {
    const t = Date.now();
    try { await step(); } catch { /* the feed will retry its own way */ }
    recordPerf('запуск: ' + names[i], Date.now() - t);
  }
}
