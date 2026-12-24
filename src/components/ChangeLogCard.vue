<!-- "What changed": the journal of taste-list changes with one-tap revert -->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-2" data-change-log>
    <button class="w-full flex items-center justify-between text-left" @click="open = !open">
      <h2 class="text-lg font-medium">🕘 Что изменилось <span class="text-xs text-gray-400">({{ log.length }})</span></h2>
      <span class="text-gray-400 text-sm">{{ open ? '▲' : '▼' }}</span>
    </button>
    <p v-if="!log.length" class="text-sm text-gray-500">Пока ничего не менялось.</p>
    <button v-if="aiCount" class="w-full py-2 rounded-lg bg-purple-700 text-sm" @click="undoAi">↩︎ Отменить всё от ИИ за последний час ({{ aiCount }})</button>
    <template v-else-if="!open">
      <div v-for="(e, i) in log.slice(0, 3)" :key="'c' + i" class="text-xs text-gray-300 truncate" :class="{ 'opacity-50': e.reverted }">{{ describe(e) }}</div>
      <button class="text-xs text-pink-300" @click="open = true">Показать всё</button>
    </template>
    <template v-else>
      <p class="text-xs text-gray-400">Изменения списков «Нравится», «Очень нравится», «Не нравится» и «Любимые авторы». Любое можно отменить.</p>
      <div v-for="(e, i) in shown" :key="e.t + e.list + e.tag + e.op + i" class="pop-in flex items-center justify-between gap-2 text-sm bg-gray-700 rounded px-3 py-2" :class="{ 'opacity-50': e.reverted }">
        <div class="min-w-0">
          <div class="break-words">{{ describe(e) }}</div>
          <div class="text-[11px] text-gray-400">{{ when(e.t) }} · {{ e.src || '—' }}{{ e.reverted ? ' · отменено' : '' }}</div>
        </div>
        <button v-if="!e.reverted" class="shrink-0 px-2 py-1 rounded bg-gray-600 text-xs" @click="revert(e)">↩︎ Отменить</button>
      </div>
      <button v-if="log.length > shown.length" class="text-xs text-pink-300" @click="limit += 30">Показать ещё</button>
    </template>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { aiEntriesSince, revertedAll, readLog, revertedList, markReverted, describeEntry, setChangeSource } from '../services/changeLog';

export default {
  name: 'ChangeLogCard',
  emits: ['reverted'],
  data() { return { log: readLog(), limit: 20, open: false }; },
  computed: { aiCount() { return aiEntriesSince(this.log, Date.now() - 3600000).length; }, shown() { return this.log.slice(0, this.limit); } },
  methods: {
    describe: describeEntry,
    async undoAi() {
      const entries = aiEntriesSince(this.log, Date.now() - 3600000);
      const prefs = (await StorageService.getPreferences()) || {};
      const patch = revertedAll(prefs, entries);
      if (patch) { setChangeSource('откат ИИ'); await StorageService.storePreferences(patch); RecommendationSystem.updateUserProfile().catch(() => {}); }
      entries.forEach(markReverted);
      this.log = readLog();
      this.$emit('reverted');
    },
    when(t) { return new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); },
    async revert(e) {
      const prefs = (await StorageService.getPreferences()) || {};
      const next = revertedList(prefs, e);
      if (next) {
        const patch = { [e.list]: next };
        // "Очень нравится" always sits inside "Нравится"
        if (e.list === 'likedTags') patch.boostedTags = (prefs.boostedTags || []).filter(t => next.includes(t));
        setChangeSource('откат');
        await StorageService.storePreferences(patch);
        RecommendationSystem.updateUserProfile().catch(() => {});
      }
      markReverted(e);
      this.log = readLog();
      this.$emit('reverted');
    },
  },
};
</script>
