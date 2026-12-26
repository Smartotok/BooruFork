// Start-up order, most important first: the sources, then what the user likes and dislikes
// (the profile the feed ranks with), then the blacklist and the list of arts already rated.
// Each step is started right away, so by the time the feed asks, the data is ready.
import BooruService from './BooruService.js';
import RecommendationSystem from './RecommendationSystem.js';
import { recordPerf } from './errorLog.js';
import { refreshAllSmart } from './smartCollections.js';
import { useSettingsStore } from '../stores/settings';

export async function warmUp() {
  setTimeout(() => { refreshAllSmart().catch(() => {}); }, 20000);
  const steps = [
    () => BooruService.initialize(),
    () => RecommendationSystem.callWorker('refreshUserProfile', { sentAt: Date.now() }),
    async () => { await useSettingsStore().initialize(); await RecommendationSystem.loadTagRules(); },
  ];
  const names = ['источники', 'профиль вкусов', 'чёрный список и правила'];
  for (const [i, step] of steps.entries()) {
    const t = Date.now();
    let note = '';
    try {
      const r = await step();
      if (r && typeof r === 'object' && r.mode) note = `${r.mode}, строк ${r.rows}, ждал воркер ${r.queuedMs || 0} мс, чтение настроек ${r.prefsMs || 0} мс, загрузка ML ${r.mlMs || 0} мс, память ${r.memoryMs} мс, чтение ${r.readMs} мс, обучение ${r.learnMs} мс${r.backfill ? ', ДООБУЧЕНИЕ ML' : ''}, снимок ${r.saveMs} мс${r.saveError ? ' ОШИБКА ' + r.saveError : ''}`;
    } catch { /* the feed will retry its own way */ }
    recordPerf('запуск: ' + names[i], Date.now() - t, note);
  }
}
