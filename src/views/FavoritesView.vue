<template>
  <div class="h-screen overflow-y-auto pb-16">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link
        to="/profile"
        class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1"
      >
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Favorited Posts</h1>
    </div>
    <div class="px-4 pt-3"><input v-model="q" class="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Поиск по тегам и авторам" /></div>
    <PostGrid :posts="shown" @post-clicked="onPostClicked" />
  </div>
</template>

<script>
import { setSearchSession } from '../services/searchSession.js';
import PostGrid from '../components/PostGrid.vue';
import StorageService from '../services/StorageService';
import { postFilterMixin } from '../mixins/postFilterMixin';
import { useSettingsStore } from '../stores/settings';

export default {
  name: 'FavoritesView',
  mixins: [postFilterMixin],
  components: {
    PostGrid,
  },
  data() {
    return {
      posts: [],
      q: '',
    };
  },
  computed: {
    shown() {
      const words = this.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) return this.posts;
      return this.posts.filter(p => { const hay = ` ${p.tag_string || ''} ${p.tag_string_artist || ''} ${p.tag_string_character || ''} ${p.tag_string_copyright || ''} ${p.tag_string_general || ''} `.toLowerCase(); return words.every(w => hay.includes(w)); });
    },
    settingsVersion() {
      return useSettingsStore().settingsVersion;
    },
  },
  watch: {
    settingsVersion() {
      this.loadFavorites();
    },
  },
  beforeRouteEnter(to, from, next) {
    next(vm => {
      vm.loadFavorites();
    });
  },
  methods: {
    async loadFavorites() {
      const favoritedInteractions = await StorageService.getInteractions('favorite');
      const allPosts = favoritedInteractions
        .filter(interaction => interaction.value > 0)
        .map(interaction => interaction.metadata.post);
      this.posts = await this.filterPostsBySettings(allPosts);
    },
    onPostClicked({ index }) {
      const post = this.shown[index];
      if (this.q.trim()) {
        const list = this.shown;
        setSearchSession({ posts: list, loadMore: async () => list });
        this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post?.id } });
        return;
      }
      this.$router.push({
        name: 'Viewer',
        params: { source: 'favorites' },
        query: { start: index, postId: post?.id }
      });
    },
  },
};
</script> 