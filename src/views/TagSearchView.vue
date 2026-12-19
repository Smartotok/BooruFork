<!--
  Tag search, like Danbooru's posts page: type a tag, pick the exact one from
  the suggestions, and get a grid of matching arts. Tapping one opens it in
  the post viewer.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white" @scroll.passive="onScroll">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link to="/profile" class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Поиск</h1>
    </div>

    <div class="p-4 space-y-3">
      <TagInput placeholder="Тег, например hatsune_miku" button-label="Искать" @submit="addTag" />
      <div class="flex flex-wrap gap-2">
        <button v-for="tag in tags" :key="tag" class="px-3 py-1 rounded-full bg-pink-600/20 text-pink-300 text-sm" @click="removeTag(tag)">{{ tag }} ✕</button>
      </div>
      <p v-if="tags.length" class="text-xs text-gray-500">Можно добавить несколько тегов: покажутся посты со всеми сразу.</p>
    </div>

    <p v-if="error" class="text-center text-red-400 text-sm px-4">{{ error }}</p>
    <p v-else-if="searched && !loading && !posts.length" class="text-center text-gray-400 py-8">Ничего не найдено</p>
    <PostGrid v-if="posts.length" :posts="posts" @post-clicked="open" />
    <p v-if="loading" class="text-center text-gray-400 py-4">Загрузка…</p>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';
import PostGrid from '../components/PostGrid.vue';
import TagInput from '../components/TagInput.vue';
import { useSettingsStore } from '../stores/settings';
import { getSearchSession, setSearchSession } from '../services/searchSession.js';

const PAGE_SIZE = 40;
const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

export default {
  name: 'TagSearchView',
  components: { PostGrid, TagInput },
  data() {
    return { tags: [], posts: [], page: 1, done: false, loading: false, searched: false, error: '' };
  },
  mounted() {
    // Coming back from the viewer: restore the last search
    const last = getSearchSession();
    if (last.query) {
      this.tags = last.query.split(' ');
      this.posts = last.posts;
      this.page = last.page;
      this.done = last.done;
      this.searched = true;
    }
  },
  methods: {
    addTag(tag) {
      if (!this.tags.includes(tag)) this.tags = [...this.tags, tag];
      this.search();
    },
    removeTag(tag) {
      this.tags = this.tags.filter(t => t !== tag);
      if (this.tags.length) this.search();
      else { this.posts = []; this.searched = false; setSearchSession({ query: '', posts: [], page: 1, done: false }); }
    },
    async search() {
      this.posts = []; this.page = 1; this.done = false; this.error = ''; this.searched = true;
      await this.loadMore();
    },
    queryString() {
      const ratings = useSettingsStore().ratings || ['general'];
      const codes = ratings.map(r => RATING_CODES[r]).filter(Boolean);
      const ratingTag = codes.length && codes.length < 4 ? ` rating:${codes.join(',')}` : '';
      return this.tags.join(' ') + ratingTag;
    },
    async loadMore() {
      if (this.loading || this.done || !this.tags.length) return;
      this.loading = true;
      const settings = useSettingsStore();
      const blocked = settings.blacklistTags || [];
      try {
        const batch = await BooruService.getPosts({ tags: this.queryString(), page: this.page, limit: PAGE_SIZE, skipSort: true });
        if (!batch || batch.length === 0) this.done = true;
        const seen = new Set(this.posts.map(p => `${p.source}|${p.id}`));
        const fresh = (batch || []).filter(p => p && p.id && !seen.has(`${p.source}|${p.id}`)
          && !(blocked.length && (p.tag_string || '').split(' ').some(t => blocked.includes(t))));
        this.posts = [...this.posts, ...fresh];
        this.page += 1;
      } catch (e) {
        this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
      }
      this.loading = false;
      setSearchSession({ query: this.tags.join(' '), posts: this.posts, page: this.page, done: this.done });
    },
    onScroll(event) {
      const el = event.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 600) this.loadMore();
    },
    open({ post, index }) {
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post.id } });
    },
  },
};
</script>
