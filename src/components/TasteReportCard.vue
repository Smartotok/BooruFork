<!-- What you like: top tags, artists and how it changed month by month -->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-2">
    <button class="w-full flex items-center justify-between text-left" @click="toggle">
      <h2 class="text-lg font-medium">📊 Мой вкус</h2>
      <span class="text-gray-400 text-sm">{{ open ? '▲' : '▼' }}</span>
    </button>
    <template v-if="open">
      <p v-if="!report" class="text-sm text-gray-500">Считаю…</p>
      <template v-else-if="!report.likes && !report.dislikes">
        <p class="text-sm text-gray-500">Пока нет лайков и дизлайков.</p>
      </template>
      <template v-else>
        <p class="text-sm text-gray-300">👍 {{ report.likes }} · 👎 {{ report.dislikes }}</p>
        <div v-if="report.tags.length"><div class="text-xs text-gray-400 mb-1">Частые теги в лайках</div>
          <div class="flex flex-wrap gap-1"><span v-for="[t, n] in report.tags" :key="t" class="px-2 py-0.5 rounded-full bg-gray-700 text-xs">{{ t }} <span class="text-gray-400">{{ n }}</span></span></div></div>
        <div v-if="report.artists.length"><div class="text-xs text-gray-400 mb-1">Авторы</div>
          <div class="flex flex-wrap gap-1"><span v-for="[t, n] in report.artists" :key="t" class="px-2 py-0.5 rounded-full bg-pink-900/50 text-xs">{{ t }} <span class="text-gray-400">{{ n }}</span></span></div></div>
        <div v-if="report.disliked.length"><div class="text-xs text-gray-400 mb-1">Частые теги в дизлайках</div>
          <div class="flex flex-wrap gap-1"><span v-for="[t, n] in report.disliked" :key="t" class="px-2 py-0.5 rounded-full bg-red-900/40 text-xs">{{ t }} <span class="text-gray-400">{{ n }}</span></span></div></div>
        <div v-if="report.weeks && report.weeks.some(w => w.count)"><div class="text-xs text-gray-400 mb-1">По неделям</div>
          <div v-for="w in report.weeks" :key="w.label" class="text-xs text-gray-300 mb-0.5"><b>{{ w.label }}</b> ({{ w.count }}): {{ w.tags.join(', ') || '—' }}</div></div>
        <div><div class="text-xs text-gray-400 mb-1">Лайки по месяцам</div>
          <div class="flex items-end gap-2 h-16">
            <div v-for="m in report.trend" :key="m.month" class="flex-1 flex flex-col items-center justify-end">
              <div class="w-full bg-pink-600 rounded-t" :style="{ height: barHeight(m.count) + 'px' }"></div>
              <span class="text-[10px] text-gray-400">{{ m.month.slice(5) }}</span>
            </div>
          </div></div>
      </template>
    </template>
  </div>
</template>
<script>
import StorageService from '../services/StorageService';
import { buildTasteReport } from '../services/tasteReport.js';
export default {
  name: 'TasteReportCard',
  data() { return { open: false, report: null }; },
  methods: {
    async toggle() {
      this.open = !this.open;
      if (this.open && !this.report) {
        try { this.report = buildTasteReport(await StorageService.getInteractions(['like', 'favorite', 'dislike'])); } catch { this.report = buildTasteReport([]); }
      }
    },
    barHeight(n) {
      const max = Math.max(1, ...this.report.trend.map(m => m.count));
      return Math.max(2, Math.round((n / max) * 48));
    },
  },
};
</script>
