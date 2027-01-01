<!-- "Эти арты вам могут понравиться": a fresh grid, 👍/👎 per art, never repeats -->
<template>
  <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" style="touch-action: pan-y">
    <div class="flex items-center justify-between gap-2 mb-2">
      <p class="text-sm text-gray-300">Эти арты вам могут понравиться</p>
      <button v-if="posts.length" class="px-3 py-1 rounded-lg bg-pink-600 text-sm font-medium shrink-0" @click="openFeed(posts[0])">▶ Лента</button>
    </div>
    <p v-if="error" class="text-sm text-red-300 mb-2">{{ error }}</p>
    <div class="grid grid-cols-2 gap-2">
      <div v-for="p in posts" :key="p.source + p.id" class="pop-in relative rounded-xl overflow-hidden bg-gray-800">
        <img :src="p.preview_file_url || p.sample_url" class="w-full h-40 object-cover" loading="lazy" @click="openFeed(p)" />
        <div class="absolute bottom-0 inset-x-0 flex justify-between p-1 bg-black/50">
          <button class="px-3 py-1 rounded-lg text-lg" :class="state[key(p)] === 1 ? 'bg-green-700' : ''" @click="rate(p, 1)">👍</button>
          <button class="px-3 py-1 rounded-lg text-lg" :class="state[key(p)] === -1 ? 'bg-red-700' : ''" @click="rate(p, -1)">👎</button>
        </div>
      </div>
    </div>
    <p v-if="!posts.length && !loading && !error" class="text-sm text-gray-500">Свежих артов не нашлось. Попробуйте позже.</p>
    <button class="mt-3 w-full py-3 rounded-xl bg-blue-600 font-semibold" :disabled="loading" @click="more">{{ loading ? 'Ищу…' : 'Ещё подборка' }}</button>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { useInteractionsStore } from '../stores/interactions';
import { useSettingsStore } from '../stores/settings';
import { setSearchSession } from '../services/searchSession.js';
import { pickAiQueries } from '../services/aiTaste.js';
import { aiFeedPool } from '../services/aiWishes.js';
import { seenKeys } from '../services/seenIds.js';
import { readShown, addShown, pickFresh } from '../services/aiTiles.js';

const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

export default {
  name: 'AiTiles',
  data() { return { posts: [], loading: false, error: '', state: {}, cursor: 0, all: [] }; },
  mounted() { this.more(); },
  methods: {
    key: p => `${p.source}|${p.id}`,
    async more() {
      if (this.loading) return;
      this.loading = true; this.error = '';
      try {
        const prefs = (await StorageService.getPreferences()) || {};
        const pool = [...aiFeedPool(prefs.aiQueries || []), ...(prefs.boostedTags || []), ...(prefs.likedTags || [])];
        const { picked, cursor } = pickAiQueries(pool, this.cursor, 3);
        this.cursor = cursor;
        if (!picked.length) { this.error = 'Пока нечего предложить: отметьте несколько тегов как «нравится».'; this.loading = false; return; }
        const codes = (useSettingsStore().ratings || ['general']).map(r => RATING_CODES[r]).filter(Boolean);
        const suffix = codes.length && codes.length < 4 ? ` rating:${codes.join(',')}` : '';
        const blocked = useSettingsStore().activeBlacklist || [];
        let viewed = [];
        try { const h = await StorageService.getViewedPosts(); viewed = [...Object.keys(h || {}), ...seenKeys()]; } catch { /* ignore */ }
        const results = await Promise.allSettled(picked.map(q => BooruService.getPosts({ tags: q + suffix, page: 1 + Math.floor(Math.random() * 5), limit: 30, skipSort: true })));
        await RecommendationSystem.loadRatedKeys(true);
        const all = results.flatMap(r => (r.status === 'fulfilled' ? r.value || [] : []))
          .filter(p => !RecommendationSystem.isRated(p))
          .filter(p => !(blocked.length && (p.tag_string || '').split(' ').some(t => blocked.includes(t))));
        all.sort(() => Math.random() - 0.5);
        const fresh = pickFresh(all, readShown(), viewed, 6);
        addShown(fresh.map(this.key));
        this.posts = fresh;
        this.all = [...this.all, ...fresh];
        this.state = {};
        if (!fresh.length) this.error = 'Всё найденное уже показывалось. Нажмите «Ещё подборка».';
      } catch (e) { this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e); }
      this.loading = false;
    },
    // Feed mode: the shown arts open in the viewer, and scrolling on brings new picks
    openFeed(p) {
      const start = Math.max(0, this.all.findIndex(x => this.key(x) === this.key(p)));
      setSearchSession({ posts: this.all, loadMore: async () => { await this.more(); return this.all; } });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start, postId: p.id } });
    },
    rate(p, v) {
      if (this.state[this.key(p)] === v) return;
      this.state = { ...this.state, [this.key(p)]: v };
      useInteractionsStore().logInteraction({ postId: p.id, type: v > 0 ? 'like' : 'dislike', value: 1, metadata: { post: p } });
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
  },
};
</script>
