<!-- Recently hidden authors: one tap brings an author back -->
<template>
  <div v-if="names.length" class="px-4 mt-3">
    <div class="text-sm font-semibold mb-1">🚫 Недавно скрытое</div>
    <div class="flex flex-wrap gap-2">
      <button v-for="n in names" :key="n" class="pop-in press px-3 py-1 rounded-full text-sm bg-gray-800 border border-gray-700" @click="restore(n)">
        {{ n.replace(/_/g, ' ') }} <span class="text-pink-300">↩</span>
      </button>
    </div>
    <p class="text-xs text-gray-500 mt-1">Нажмите на автора, чтобы вернуть его в ленту.</p>
  </div>
</template>
<script>
import ReportService from '../services/ReportService';
export default {
  name: 'RecentHidden',
  data() { return { names: [] }; },
  async mounted() { await this.load(); },
  methods: {
    async load() { try { this.names = (await ReportService.getReportedArtists()).slice(0, 6); } catch { this.names = []; } },
    async restore(name) {
      await ReportService.removeReport('artist', name);
      await this.load();
    },
  },
};
</script>
