<!--
  A grid of posts for one search (a pool, a user's uploads, favorites, a
  saved search, an artist), with New / Popular tabs and endless loading.
  Opened with query: tags, title, sub (subtitle), tabs=0 (hide the tabs),
  dan=1 (Danbooru only).
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white" @scroll.passive="onScroll">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <button class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1" @click="$router.back()">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </button>
    </div>
    <div class="px-4 pt-2 text-center">
      <h1 class="text-2xl font-bold break-words">{{ title }}</h1>
      <p v-if="sub" class="text-sm text-pink-400">{{ sub }}</p>
      <p v-if="postCount != null" class="text-xs text-gray-400 mt-1">Всего артов с этим запросом: {{ postCount.toLocaleString('ru-RU') }}</p>
    </div>

    <div v-if="showTabs" class="flex justify-center my-4">
      <div class="inline-flex bg-gray-800 rounded-xl p-1">
        <button v-for="t in tabs" :key="t.id" class="px-5 py-2 rounded-lg text-sm font-medium"
          :class="tab === t.id ? 'bg-indigo-600 text-white' : 'text-gray-300'" @click="setTab(t.id)">{{ t.label }}</button>
      </div>
    </div>

    <div v-if="!danOnly" class="px-4 mb-2"><SourceChips v-model="selectedSources" @update:model-value="reload" /></div>

    <p v-if="error" class="text-center text-red-400 text-sm px-4 py-3">{{ error }}</p>
    <p v-else-if="loaded && !loading && !posts.length" class="text-center text-gray-400 py-8">Ничего не найдено</p>
    <PostGrid v-if="posts.length" :posts="posts" @post-clicked="open" />
    <p v-if="loading" class="text-center text-gray-400 py-4">Загрузка…</p>
  </div>
</template>

<script>
import { splitSearchTags, matchesLocalTags } from '../services/tagLimit.js';
import { filterBrowsePosts } from '../services/searchFilters';
import BooruService from '../services/BooruService';
import PostGrid from '../components/PostGrid.vue';
import SourceChips from '../components/SourceChips.vue';
import { useSettingsStore } from '../stores/settings';
import { setSearchSession } from '../services/searchSession.js';

const PAGE_SIZE = 40;
const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

export default {
  name: 'PostBrowseView',
  components: { PostGrid, SourceChips },
  data() {
    return {
      postCount: null, tab: 'new', posts: [], page: 1, done: false, loading: false, loaded: false, error: '',
      selectedSources: [], danbooruUrl: '',
      tabs: [{ id: 'new', label: 'Новое' }, { id: 'popular', label: 'Популярное' }],
    };
  },
  computed: {
    q() { return this.$route.query; },
    title() { return this.q.title || this.q.tags || 'Посты'; },
    sub() { return this.q.sub || ''; },
    showTabs() { return this.q.tabs !== '0'; },
    danOnly() { return this.q.dan === '1'; },
  },
  async mounted() {
    this.loadCount();
    if (this.danOnly) {
      const adapter = await BooruService.danbooru();
      if (!adapter) { this.error = 'Для этого нужен Danbooru в списке источников (Настройки → Sources).'; this.loaded = true; return; }
      this.danbooruUrl = adapter.baseUrl;
    }
    this.reload();
  },
  methods: {
    setTab(id) { this.tab = id; this.reload(); },
    queryString() {
      const ratings = useSettingsStore().ratings || ['general'];
      const codes = ratings.map(r => RATING_CODES[r]).filter(Boolean);
      const ratingTag = codes.length && codes.length < 4 ? ` rating:${codes.join(',')}` : '';
      const order = this.tab === 'popular' && this.showTabs ? ' order:score' : '';
      return `${this.q.tags || ''}${order}${ratingTag}`.trim();
    },
    /** At most 2 tags go to a free Danbooru account; the rest is checked on the phone. */
    async loadCount() {
      try {
        const tags = this.queryString().split(/\s+/).filter(w => w && !/^(order|rating):/.test(w)).join(' ');
        if (!tags) { this.postCount = null; return; }
        const adapter = await BooruService.danbooru();
        if (!adapter || typeof adapter.countPosts !== 'function') return;
        this.postCount = await adapter.countPosts(tags);
      } catch { this.postCount = null; }
    },
    searchParts() {
      const words = this.queryString().split(/\s+/).filter(Boolean);
      const meta = words.filter(w => /^(order|rating):/.test(w));
      const tags = words.filter(w => !/^(order|rating):/.test(w));
      if (tags.filter(t => !/^[-~]/.test(t)).length <= 2 && words.filter(w => !/^order:/.test(w)).length <= 2) return { server: words.join(' '), local: [] };
      const { server, local } = splitSearchTags(tags);
      return { server: [...server, ...meta.filter(m => m.startsWith('order:'))].join(' '), local: [...local, ...meta.filter(m => m.startsWith('rating:'))] };
    },
    reload() {
      this.posts = []; this.page = 1; this.done = false; this.error = '';
      this.loadMore();
    },
    async loadMore() {
      if (this.loading || this.done) return;
      if (this.danOnly && !this.danbooruUrl) return;
      this.loading = true;
      const blocked = useSettingsStore().blacklistTags || [];
      const sources = this.danOnly ? [this.danbooruUrl] : this.selectedSources;
      try {
        const parts = this.searchParts();
        let batch = [];
        let kept = [];
        for (let round = 0; round < (parts.local.length ? 6 : 1); round++) {
          batch = await BooruService.getPosts({ tags: parts.server, page: this.page, limit: PAGE_SIZE, skipSort: true, sources });
          if (!batch || batch.length === 0) { this.done = true; break; }
          const part = (batch || []).filter(p => matchesLocalTags(p, parts.local));
          kept = [...kept, ...part];
          this.page += 1;
          if (kept.length >= 12) break;
        }
        const seen = new Set(this.posts.map(p => `${p.source}|${p.id}`));
        const filtered = await filterBrowsePosts(kept);
        const fresh = filtered.filter(p => p && p.id && !seen.has(`${p.source}|${p.id}`)
          && !(blocked.length && (p.tag_string || '').split(' ').some(t => blocked.includes(t))));
        this.posts = [...this.posts, ...fresh];
      } catch (e) {
        this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
      }
      this.loading = false;
      this.loaded = true;
    },
    onScroll(event) {
      const el = event.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 600) this.loadMore();
    },
    open({ post, index }) {
      setSearchSession({ posts: this.posts, loadMore: async () => { await this.loadMore(); return this.posts; } });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post.id } });
    },
  },
};
</script>
