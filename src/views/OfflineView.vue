<template>
  <div class="h-screen overflow-y-auto pb-16 text-white">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <button class="absolute left-0 text-pink-500 flex items-center gap-1" @click="$router.back()">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </button>
      <h1 class="text-2xl font-bold">📴 Для офлайна</h1>
    </div>
    <div class="px-4 py-3 space-y-2">
      <p class="text-xs text-gray-400">Арты, сохранённые на телефон ({{ posts.length }}). Работают без интернета. Включите «Кеш артов для офлайна» или сохраняйте вручную через «Меню».</p>
      <input v-model="filter" class="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Фильтр по тегам через пробел" />
      <button v-if="posts.length" class="px-3 py-1.5 rounded bg-gray-800 text-red-300 text-xs" @click="clearAll">🗑 Очистить сохранённое</button>
      <p v-if="loaded && !posts.length" class="text-center text-gray-400 py-6">Пока ничего не сохранено.</p>
    </div>
    <PostGrid :posts="shown" @post-clicked="open" />
  </div>
</template>

<script>
import PostGrid from '../components/PostGrid.vue';
import { setSearchSession } from '../services/searchSession.js';
import { loadOfflinePosts, filterByTags, clearOfflineCache } from '../services/offlineCache.js';

export default {
  name: 'OfflineView',
  components: { PostGrid },
  data() { return { posts: [], loaded: false, filter: '' }; },
  computed: { shown() { return filterByTags(this.posts, this.filter); } },
  async mounted() { this.posts = await loadOfflinePosts(); this.loaded = true; },
  methods: {
    open({ index }) {
      const post = this.shown[index];
      setSearchSession({ posts: this.shown });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post && post.id } });
    },
    async clearAll() {
      if (!window.confirm('Удалить все сохранённые для офлайна арты?')) return;
      await clearOfflineCache();
      this.posts = [];
    },
  },
};
</script>
