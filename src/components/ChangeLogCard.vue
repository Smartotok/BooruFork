<!-- "What changed": the journal of taste-list changes with one-tap revert -->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-2" data-change-log>
    <h2 class="text-lg font-medium">🕘 Что изменилось</h2>
    <p class="text-xs text-gray-400">Последние изменения списков «Нравится», «Очень нравится», «Не нравится» и «Любимые авторы». Любое можно отменить.</p>
    <p v-if="!shown.length" class="text-sm text-gray-500">Пока ничего не менялось.</p>
    <div v-for="(e, i) in shown" :key="e.t + e.list + e.tag + e.op + i" class="pop-in flex items-center justify-between gap-2 text-sm bg-gray-700 rounded px-3 py-2" :class="{ 'opacity-50': e.reverted }">
      <div class="min-w-0">
        <div class="break-words">{{ describe(e) }}</div>
        <div class="text-[11px] text-gray-400">{{ when(e.t) }} · {{ e.src || '—' }}{{ e.reverted ? ' · отменено' : '' }}</div>
      </div>
      <button v-if="!e.reverted" class="shrink-0 px-2 py-1 rounded bg-gray-600 text-xs" @click="revert(e)">↩︎ Отменить</button>
    </div>
    <button v-if="log.length > shown.length" class="text-xs text-pink-300" @click="limit += 30">Показать ещё</button>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { readLog, revertedList, markReverted, describeEntry, setChangeSource } from '../services/changeLog';

export default {
  name: 'ChangeLogCard',
  emits: ['reverted'],
  data() { return { log: readLog(), limit: 20 }; },
  computed: { shown() { return this.log.slice(0, this.limit); } },
  methods: {
    describe: describeEntry,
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
