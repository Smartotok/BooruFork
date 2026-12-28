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
    <div class="px-4 pt-3 flex gap-2"><input v-model="q" class="min-w-0 flex-1 bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Поиск по тегам и авторам" /><select v-model="sort" class="bg-gray-800 rounded-xl px-2 py-2 text-sm"><option v-for="s in FAV_SORTS" :key="s.id" :value="s.id">{{ s.label }}</option></select></div>
    <div class="px-4 pt-2 flex gap-2 text-xs text-gray-400 items-center"><span>С</span><input v-model="dateFrom" type="date" class="min-w-0 flex-1 bg-gray-800 rounded-xl px-2 py-1 text-white" /><span>по</span><input v-model="dateTo" type="date" class="min-w-0 flex-1 bg-gray-800 rounded-xl px-2 py-1 text-white" /></div>
    <PostGrid :posts="shown" @post-clicked="onPostClicked" />
  </div>
</template>

<script>
import { setSearchSession } from '../services/searchSession.js';
import { FAV_SORTS, sortFavorites } from '../services/favSort.js';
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
      entries: [],
      sort: 'new',
      FAV_SORTS,
      q: '',
      dateFrom: '',
      dateTo: '',
    };
  },
  computed: {
    shown() {
      const words = this.q.toLowerCase().split(/\s+/).filter(Boolean);
      // Date range by the time the art was liked (inclusive, local days)
      const from = this.dateFrom ? new Date(this.dateFrom + 'T00:00:00').getTime() : -Infinity;
      const to = this.dateTo ? new Date(this.dateTo + 'T23:59:59.999').getTime() : Infinity;
      const inRange = this.entries.filter(e => { const t = Number(e.timestamp) || 0; return t >= from && t <= to; });
      const sorted = sortFavorites(inRange, this.sort);
      if (!words.length) return sorted;
      return sorted.filter(p => { const hay = ` ${p.tag_string || ''} ${p.tag_string_artist || ''} ${p.tag_string_character || ''} ${p.tag_string_copyright || ''} ${p.tag_string_general || ''} `.toLowerCase(); return words.every(w => hay.includes(w)); });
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
      const kept = favoritedInteractions.filter(interaction => interaction.value > 0);
      const allowed = await this.filterPostsBySettings(kept.map(i => i.metadata.post));
      const ok = new Set(allowed.map(p => p && p.id));
      this.entries = kept.filter(i => ok.has(i.metadata.post && i.metadata.post.id)).map(i => ({ post: i.metadata.post, timestamp: i.timestamp }));
      this.posts = allowed;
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
        query: { start: index, postId: post?.id, fsort: this.sort }
      });
    },
  },
};
</script> 