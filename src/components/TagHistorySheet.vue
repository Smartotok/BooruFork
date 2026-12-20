<!-- Danbooru tag edit history of one post, shown in the app. -->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[65] bg-gray-950 text-white flex flex-col" role="dialog" aria-modal="true">
      <div class="flex items-center gap-3 px-4 pb-3 border-b border-gray-800" style="padding-top: calc(0.75rem + env(safe-area-inset-top, 0));">
        <button class="text-2xl px-2" aria-label="Back" @click="$emit('close')">←</button>
        <h2 class="text-lg font-semibold">История тегов</h2>
      </div>
      <div class="flex-1 overflow-y-auto p-4 space-y-3">
        <p v-if="loading" class="text-gray-400 text-center">Загрузка…</p>
        <p v-else-if="error" class="text-red-300 text-center">{{ error }}</p>
        <p v-else-if="!versions.length" class="text-gray-400 text-center">Правок нет.</p>
        <div v-for="v in versions" :key="v.id || v.version" class="bg-gray-900 rounded-xl p-3 text-sm">
          <div class="text-xs text-gray-400 mb-2">Версия {{ v.version }} · {{ formatDate(v.updated_at) }}</div>
          <div v-if="(v.added_tags || []).length" class="flex flex-wrap gap-1 mb-1">
            <span v-for="t in v.added_tags" :key="'a' + t" class="px-2 py-0.5 rounded bg-green-900/60 text-green-200 text-xs">+ {{ t }}</span>
          </div>
          <div v-if="(v.removed_tags || []).length" class="flex flex-wrap gap-1">
            <span v-for="t in v.removed_tags" :key="'r' + t" class="px-2 py-0.5 rounded bg-red-900/60 text-red-200 text-xs">− {{ t }}</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import BooruService from '../services/BooruService';

export default {
  name: 'TagHistorySheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { versions: [], loading: true, error: '' }; },
  async mounted() {
    try {
      const adapter = await BooruService.danbooru();
      if (!adapter) throw new Error('Danbooru не включён в источниках.');
      this.versions = await adapter.listPostVersions(this.post.id);
    } catch (e) {
      this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
    }
    this.loading = false;
  },
  methods: {
    formatDate(value) {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
    },
  },
};
</script>
