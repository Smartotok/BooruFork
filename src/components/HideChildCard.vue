<!-- Arts that have a "parent" are usually variants of another art -->
<template>
  <div class="bg-gray-800 rounded-lg p-4 flex items-center justify-between gap-3">
    <div>
      <h2 class="text-lg font-medium">Скрывать арты с «родителем»</h2>
      <p class="text-xs text-gray-400">Такие арты обычно — вариации другого арта (parent). Скрыты в рекомендациях и «Для вас».</p>
    </div>
    <input type="checkbox" class="w-5 h-5 shrink-0" :checked="on" @change="toggle" />
  </div>
</template>
<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
export default {
  name: 'HideChildCard',
  data() { return { on: true }; },
  async mounted() { try { this.on = ((await StorageService.getPreferences()) || {}).hideChildPosts !== false; } catch { /* default */ } },
  methods: {
    async toggle(e) {
      this.on = e.target.checked;
      await StorageService.storePreferences({ hideChildPosts: this.on });
      RecommendationSystem.hideChildPosts = this.on;
    },
  },
};
</script>
