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
      <h1 class="text-2xl font-bold">Likes</h1>
    </div>
    <div class="px-4 pt-3 flex gap-2">
      <button class="flex-1 py-2 rounded-xl text-sm" :class="tab === 'likes' ? 'bg-pink-600' : 'bg-gray-800'" @click="tab = 'likes'">Лайки</button>
      <button class="flex-1 py-2 rounded-xl text-sm" :class="tab === 'dl' ? 'bg-pink-600' : 'bg-gray-800'" @click="tab = 'dl'">Скачанные ({{ dl.length }})</button>
    </div>
    <p v-if="tab === 'dl' && !dl.length" class="px-4 pt-3 text-xs text-gray-400">Здесь появятся арты, которые вы скачаете с этого момента (из любого источника). Что скачано раньше, приложение не помнит.</p>
    <div class="px-4 pt-3"><input v-model="q" class="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Поиск по тегам и авторам" /></div>
    <PostGrid :posts="shown" @post-clicked="onPostClicked" />
  </div>
</template>

<script>
import { setSearchSession } from '../services/searchSession.js';
import { loadDownloads } from '../services/downloadLog.js';
import PostGrid from '../components/PostGrid.vue';
import StorageService from '../services/StorageService';
import { postFilterMixin } from '../mixins/postFilterMixin';
import { useSettingsStore } from '../stores/settings';

export default {
  name: 'LikesView',
  mixins: [postFilterMixin],
  components: {
    PostGrid,
  },
  data() {
    return {
      posts: [],
      q: '',
      tab: 'likes',
      dl: [],
    };
  },
  computed: {
    shown() {
      const words = this.q.toLowerCase().split(/\s+/).filter(Boolean);
      const base = this.tab === 'dl' ? this.dl : this.posts;
      if (!words.length) return base;
      return base.filter(p => { const hay = ` ${p.tag_string || ''} ${p.tag_string_artist || ''} ${p.tag_string_character || ''} ${p.tag_string_copyright || ''} ${p.tag_string_general || ''} `.toLowerCase(); return words.every(w => hay.includes(w)); });
    },
    settingsVersion() {
      return useSettingsStore().settingsVersion;
    },
  },
  watch: {
    settingsVersion() {
      this.loadLikes();
    },
  },
  beforeRouteEnter(to, from, next) {
    next(vm => {
      vm.loadLikes();
    });
  },
  methods: {
    async loadLikes() {
      this.dl = loadDownloads().reverse().map(x => x.post);
      const likedInteractions = await StorageService.getInteractions('like');
      const allPosts = likedInteractions
        .filter(interaction => interaction.value > 0)
        .map(interaction => interaction.metadata.post);
      this.posts = await this.filterPostsBySettings(allPosts);
    },
    onPostClicked({ index }) {
      const post = this.shown[index];
      if (this.q.trim() || this.tab === 'dl') {
        const list = this.shown;
        setSearchSession({ posts: list, loadMore: async () => list });
        this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post?.id } });
        return;
      }
      this.$router.push({
        name: 'Viewer',
        params: { source: 'likes' },
        query: { start: index, postId: post?.id }
      });
    },
  },
};
</script> 