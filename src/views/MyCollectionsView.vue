<template>
  <div class="h-screen overflow-y-auto pb-16 text-white">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <button class="absolute left-0 text-pink-500 flex items-center gap-1" @click="openId ? (openId = '') : $router.back()">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </button>
      <h1 class="text-2xl font-bold">{{ current ? `${current.icon} ${current.name}` : '📁 Мои коллекции' }}</h1>
    </div>

    <div v-if="!current" class="px-4 py-3 space-y-2">
      <p v-if="loaded && !list.length" class="text-center text-gray-400 py-6">Пусто. Откройте арт в ленте → «Меню» → «В коллекцию…».</p>
      <button v-for="(c, i) in list" :key="c.id" class="pop-in press w-full flex items-center justify-between p-4 bg-gray-800 rounded-lg text-left" :style="{ animationDelay: Math.min(i, 10) * 40 + 'ms' }" @click="openId = c.id">
        <div><div class="font-medium">{{ c.icon }} {{ c.name }}</div><div class="text-xs text-gray-400">{{ c.posts.length }} артов</div></div>
        <span class="text-gray-500">›</span>
      </button>
    </div>

    <div v-else>
      <div class="px-4 py-2 flex gap-2 justify-center text-xs">
        <button class="px-3 py-1.5 rounded bg-purple-700" @click="openSimilar">✨ Похожее на эти арты</button>
        <button class="px-3 py-1.5 rounded bg-gray-800" @click="rename">✏️ Переименовать</button>
        <button class="px-3 py-1.5 rounded bg-gray-800 text-red-300" @click="remove">🗑 Удалить коллекцию</button>
      </div>
      <p v-if="!current.posts.length" class="text-center text-gray-400 py-6">В этой коллекции пока пусто.</p>
      <PostGrid :posts="current.posts" @post-clicked="openPost" />
    </div>
  </div>
</template>

<script>
import PostGrid from '../components/PostGrid.vue';
import { setSearchSession, similarTags } from '../services/searchSession.js';
import BooruService from '../services/BooruService';
import { loadCollections, saveCollections, withoutCollection, renamed } from '../services/collections';

export default {
  name: 'MyCollectionsView',
  components: { PostGrid },
  data() { return { list: [], loaded: false, openId: '' }; },
  computed: { current() { return this.list.find(c => c.id === this.openId) || null; } },
  async mounted() { this.list = await loadCollections(); this.loaded = true; },
  methods: {
    openPost({ index }) {
      const post = this.current.posts[index];
      const all = [...this.current.posts];
      const keys = new Set(all.map(p => `${p.source}|${p.id}`));
      const seed = [...this.current.posts];
      let page = 0;
      // After the collection's own arts, keep going with arts like them
      const loadMore = async () => {
        const picks = seed.sort(() => Math.random() - 0.5).slice(0, 3);
        page += 1;
        const res = await Promise.allSettled(picks.map(p => BooruService.getPosts({ tags: similarTags(p).join(' '), page: page, limit: 20, skipSort: true })));
        const fresh = res.flatMap(r => (r.status === 'fulfilled' ? r.value || [] : [])).filter(p => {
          const k = `${p.source}|${p.id}`;
          if (keys.has(k)) return false;
          keys.add(k); return true;
        });
        all.push(...fresh.sort(() => Math.random() - 0.5));
        return all;
      };
      setSearchSession({ posts: all, loadMore });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post && post.id } });
    },
    // A mini-feed made only of arts like the ones in this collection
    async openSimilar() {
      const seed = [...this.current.posts];
      if (!seed.length) return;
      const known = new Set(seed.map(p => `${p.source}|${p.id}`));
      const all = [];
      let page = 0;
      const loadMore = async () => {
        page += 1;
        const picks = [...seed].sort(() => Math.random() - 0.5).slice(0, 4);
        const res = await Promise.allSettled(picks.map(p => BooruService.getPosts({ tags: similarTags(p).join(' '), page, limit: 20, skipSort: true })));
        const fresh = res.flatMap(r => (r.status === 'fulfilled' ? r.value || [] : [])).filter(p => { const k = `${p.source}|${p.id}`; if (known.has(k)) return false; known.add(k); return true; });
        all.push(...fresh.sort(() => Math.random() - 0.5));
        return all;
      };
      await loadMore();
      if (!all.length) return;
      setSearchSession({ posts: all, loadMore });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: 0, postId: all[0].id } });
    },
    async rename() {
      const name = window.prompt('Новое название', this.current.name);
      if (name === null) return;
      this.list = renamed(this.list, this.openId, name);
      await saveCollections(this.list);
    },
    async remove() {
      if (!window.confirm(`Удалить коллекцию «${this.current.name}»? Сами арты останутся в лайках и истории.`)) return;
      this.list = withoutCollection(this.list, this.openId);
      this.openId = '';
      await saveCollections(this.list);
    },
  },
};
</script>
