<!-- Saved tag combinations as one-tap buttons under the quick search -->
<template>
  <div class="px-4 mt-2">
    <div class="flex flex-wrap gap-2">
      <span v-for="s in list" :key="s.query" class="pop-in press inline-flex items-center rounded-full bg-gray-800 border border-gray-700 text-sm overflow-hidden">
        <button class="px-3 py-1" @click="go(s.query)">🔍 {{ s.query.replace(/_/g, ' ') }}</button>
        <button class="px-2 py-1 text-gray-400" @click="remove(s.query)">✕</button>
      </span>
      <button class="px-3 py-1 rounded-full bg-gray-800 text-sm text-pink-300" @click="similarToLiked">💗 Похожие на лайкнутые</button>
      <button class="px-3 py-1 rounded-full bg-gray-800 text-sm text-pink-300" @click="adding = !adding">＋ Свой запрос</button>
    </div>
    <p v-if="hint" class="text-xs text-gray-400 mt-1">{{ hint }}</p>
    <div v-if="adding" class="pop-in flex gap-2 mt-2">
      <input v-model="text" class="flex-1 bg-gray-800 rounded-lg px-3 py-1.5 text-sm" placeholder="Теги через пробел: hatsune_miku blue_hair" @keyup.enter="add" />
      <button class="px-3 rounded-lg bg-pink-600 text-sm" @click="add">Сохранить</button>
    </div>
  </div>
</template>
<script>
import StorageService from '../services/StorageService';
import { likedSimilarTags } from '../services/likedSimilar.js';
import { withSaved, withoutSaved, cleanQuery } from '../services/savedSearches.js';
export default {
  name: 'SavedSearches',
  data() { return { hint: '', list: [], adding: false, text: '' }; },
  async mounted() { try { this.list = ((await StorageService.getPreferences()) || {}).savedSearches || []; } catch { this.list = []; } },
  methods: {
    async save() { await StorageService.storePreferences({ savedSearches: this.list }); },
    async add() {
      this.list = withSaved(this.list, this.text);
      this.text = ''; this.adding = false;
      await this.save();
    },
    async remove(q) { this.list = withoutSaved(this.list, q); await this.save(); },
    async similarToLiked() {
      const tags = likedSimilarTags(await StorageService.getInteractions(['like', 'favorite']));
      if (!tags.length) { this.hint = 'Пока мало лайков, чтобы найти общее.'; return; }
      this.hint = '';
      this.go(tags.join(' '));
    },
    go(q) { this.$router.push({ name: 'Browse', query: { tags: cleanQuery(q), title: q.replace(/_/g, ' ') } }); },
  },
};
</script>
