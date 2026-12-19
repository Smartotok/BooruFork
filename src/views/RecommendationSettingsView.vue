<!--
  Recommendation settings: tags the user likes or dislikes, added by hand.
  They nudge the ranking of the feed (liked tags up, disliked tags down) on
  top of what the app learns from likes and skips. They never hide a post.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link to="/profile" class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Рекомендации</h1>
    </div>

    <div class="max-w-2xl mx-auto p-4 space-y-4">
      <router-link to="/profile/analytics" class="flex items-center justify-between p-4 bg-gray-800 hover:bg-gray-700 rounded-lg">
        <div>
          <div class="font-medium">Profile Analytics</div>
          <div class="text-xs text-gray-400">Что приложение узнало о ваших вкусах</div>
        </div>
        <span class="text-gray-500">›</span>
      </router-link>

      <div class="bg-gray-800 rounded-lg p-4 space-y-3">
        <h2 class="text-lg font-medium text-green-400">Мне нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться в ленте чаще. Остальное из ленты не пропадёт.</p>
        <TagInput placeholder="Добавить тег…" :exclude="liked" @submit="add('liked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in liked" :key="tag" class="px-3 py-1 rounded-full bg-green-600/20 text-green-300 text-sm" @click="remove('liked', tag)">{{ tag }} ✕</button>
          <span v-if="!liked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>

      <div class="bg-gray-800 rounded-lg p-4 space-y-3">
        <h2 class="text-lg font-medium text-red-400">Мне не нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться реже. Чтобы скрывать их полностью, используйте чёрный список в настройках.</p>
        <TagInput placeholder="Добавить тег…" :exclude="disliked" @submit="add('disliked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in disliked" :key="tag" class="px-3 py-1 rounded-full bg-red-600/20 text-red-300 text-sm" @click="remove('disliked', tag)">{{ tag }} ✕</button>
          <span v-if="!disliked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import TagInput from '../components/TagInput.vue';

export default {
  name: 'RecommendationSettingsView',
  components: { TagInput },
  data() {
    return { liked: [], disliked: [] };
  },
  async mounted() {
    const preferences = await StorageService.getPreferences();
    this.liked = Array.isArray(preferences.likedTags) ? preferences.likedTags : [];
    this.disliked = Array.isArray(preferences.dislikedTags) ? preferences.dislikedTags : [];
  },
  methods: {
    add(which, tag) {
      const other = which === 'liked' ? 'disliked' : 'liked';
      // A tag is liked or disliked, not both
      this[other] = this[other].filter(t => t !== tag);
      if (!this[which].includes(tag)) this[which] = [...this[which], tag];
      this.save();
    },
    remove(which, tag) {
      this[which] = this[which].filter(t => t !== tag);
      this.save();
    },
    async save() {
      await StorageService.storePreferences({ likedTags: this.liked, dislikedTags: this.disliked });
      // The feed rebuilds its profile only on change; apply now
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
  },
};
</script>
