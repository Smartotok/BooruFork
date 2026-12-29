<!--
  "Подписки": a scrolling list of new arts from the authors you followed
  ("+ Подписаться"). Opens one art at a time, full width, loads more on scroll.
-->
<template>
  <div class="min-h-screen bg-black text-white">
    <div class="sticky top-0 z-10 bg-black/90 px-4 py-3 flex items-center gap-3">
      <button class="px-3 py-1 rounded-lg bg-gray-800" @click="$router.back()">←</button>
      <h1 class="font-semibold">Подписки</h1>
    </div>
    <p v-if="!authors.length && loaded" class="px-4 text-sm text-gray-400">Пока нет подписок. Нажмите «+ Подписаться» у автора в ленте.</p>
    <p v-if="error" class="px-4 text-sm text-amber-300">{{ error }}</p>
    <!-- One art per screen, swiped like the feed: a snap list in its own scroll box -->
    <div ref="list" class="snap-y snap-mandatory overflow-y-auto overscroll-contain" style="height: calc(100dvh - 3.5rem)" @scroll.passive="onListScroll">
      <div v-for="p in posts" :key="p.source + '|' + p.id" class="snap-start flex flex-col items-center justify-center px-2" style="height: calc(100dvh - 3.5rem)">
        <img :src="p.sample_url || p.preview_file_url || p.file_url" class="max-w-full max-h-[74%] object-contain bg-gray-900 rounded-lg" loading="lazy" />
        <div class="px-4 py-2 text-sm text-center">
          <span class="text-pink-300">{{ artistOf(p) }}</span>
          <span class="text-gray-400"> · ★ {{ p.score ?? 0 }}</span>
        </div>
      </div>
      <div class="snap-start flex items-center justify-center" style="height: calc(100dvh - 3.5rem)">
        <p v-if="loading" class="text-gray-400">Загрузка…</p>
        <p v-else-if="done && posts.length" class="text-gray-500">Это все арты</p>
      </div>
    </div>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';
import StorageService from '../services/StorageService';
import { useSettingsStore } from '../stores/settings';

const PAGE = 20;
const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

export default {
  name: 'SubscriptionsView',
  data() { return { authors: [], posts: [], page: 1, loading: false, loaded: false, done: false, error: '' }; },
  async mounted() {
    try {
      const prefs = (await StorageService.getPreferences()) || {};
      this.authors = (prefs.favoriteArtists || []).slice(0, 20);
    } catch { this.authors = []; }
    this.loaded = true;
    if (this.authors.length) this.loadMore();
  },

  methods: {
    artistOf(p) { return String(p.tag_string_artist || '').trim().split(/\s+/)[0].replace(/_/g, ' '); },
    // The list scrolls inside its own box, so the check reads that box
    onListScroll(e) {
      const el = e.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 800) this.loadMore();
    },
    async loadMore() {
      if (this.loading || this.done || !this.authors.length) return;
      this.loading = true;
      try {
        const st = useSettingsStore();
        const codes = (st.ratings || ['general']).map(r => RATING_CODES[r]).filter(Boolean);
        const rating = codes.length && codes.length < 4 ? ` rating:${codes.join(',')}` : '';
        const adapter = await BooruService.danbooru();
        if (!adapter) { this.error = 'Нужен Danbooru в списке источников.'; this.done = true; return; }
        // Danbooru allows only a few tags per search: one request per author (plus rating), merged by newest id.
        const lists = await Promise.all(this.authors.map(a => adapter.getPosts({ tags: a + rating, page: this.page, limit: PAGE, skipSort: true }).catch(() => [])));
        const batch = lists.flat().sort((x, y) => (Number(y.id) || 0) - (Number(x.id) || 0)).slice(0, PAGE);
        const known = new Set(this.posts.map(p => p.id));
        this.posts = [...this.posts, ...batch.filter(p => !known.has(p.id))];
        this.page += 1;
        if (!batch.length) this.done = true;
      } catch (e) {
        this.error = 'Не удалось загрузить подписки: ' + (e && e.message ? e.message : 'ошибка');
        this.done = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
