<!--
  "For you": a grid of everything the app thinks you may like, built from the
  tags you added by hand and the tags it has learned. Here that taste counts
  for more than in the feed (see rankPosts' `strong` option).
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
      <h1 class="text-2xl font-bold">✨ Для вас</h1>
      <p v-if="seeds.length" class="text-xs text-gray-400 mt-1 break-words">По вашим тегам: {{ seeds.slice(0, 8).join(', ') }}</p>
    </div>

    <div class="px-4 mt-3"><TagInput placeholder="Быстрый поиск по тегу…" button-label="Найти" @submit="quickSearch" /></div>
    <SavedSearches />
    <AuthorUpdates />
    <RecentHidden />

    <div v-if="dailyPicks.length" class="px-4 mt-3 fade-in" data-daily-picks>
      <div class="text-sm font-semibold mb-2">⭐ Подборка дня</div>
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button v-for="(p, i) in dailyPicks" :key="p.source + p.id" class="pop-in press shrink-0 w-28 h-28 rounded-lg overflow-hidden bg-gray-800" :style="{ animationDelay: i * 50 + 'ms' }" @click="openPick(i)">
          <img :src="p.preview_file_url || p.sample_url" class="w-full h-full object-cover" loading="lazy" />
        </button>
      </div>
    </div>

    <DescribeSearch />

    <div class="px-4 my-3 flex gap-2 justify-center">
      <button class="px-4 py-1.5 rounded-full text-sm border border-gray-600 text-gray-200" @click="reload(true)">Обновить</button>
    </div>
    <p v-if="loaded && seeds.length" class="px-4 mb-1 text-center text-xs text-gray-400">{{ done ? `Новое по вашим запросам закончилось: показано ${posts.length}. Нажмите «Обновить».` : `Новых артов подобрано: ${posts.length}` }}</p>
    <div v-if="ratingTabs().length" class="px-4 mb-2 flex gap-2 overflow-x-auto">
      <button v-for="t in ratingTabs()" :key="t" class="shrink-0 px-3 py-1 rounded-full text-xs border" :class="t === ratingTab ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-300'" @click="setRatingTab(t)">{{ t === 'all' ? 'Все' : t }}</button>
    </div>
    <div class="px-4 mb-2"><SourceChips v-model="selectedSources" @update:model-value="reload()" /></div>

    <RecommendedPools :seeds="seeds" />

    <p v-if="error" class="text-center text-red-400 text-sm px-4 py-3">{{ error }}</p>
    <p v-else-if="loaded && !seeds.length" class="text-center text-gray-400 px-6 py-8">
      Пока не из чего подбирать. Добавьте любимые теги в «Рекомендациях» или поставьте несколько лайков в ленте.
    </p>
    <p v-else-if="loaded && !loading && !posts.length" class="text-center text-gray-400 py-8">Новых артов не нашлось (просмотренные скрыты). Попробуйте «Обновить».</p>
    <PostGrid v-if="posts.length" :posts="posts" @post-clicked="open" />
    <p v-if="loading" class="text-center text-gray-400 py-4">Подбираем…</p>
  </div>
</template>

<script>
import { hasFavoriteTag } from '../services/tagActions.js';
import { postMatchesMedia } from '../services/mediaKinds';
import BooruService from '../services/BooruService';
import AuthorUpdates from '../components/AuthorUpdates.vue';
import RecentHidden from '../components/RecentHidden.vue';
import SavedSearches from '../components/SavedSearches.vue';
import RecommendationSystem from '../services/RecommendationSystem';
import { seenKeys } from '../services/seenIds.js';
import StorageService from '../services/StorageService';
import PostGrid from '../components/PostGrid.vue';
import SourceChips from '../components/SourceChips.vue';
import RecommendedPools from '../components/RecommendedPools.vue';
import TagInput from '../components/TagInput.vue';
import DescribeSearch from '../components/DescribeSearch.vue';
import { readDailyPicks, saveDailyPicks } from '../services/dailyPicks';
import { useSettingsStore } from '../stores/settings';
import { setSearchSession } from '../services/searchSession.js';
import { buildForYouQueries } from '../services/forYou.js';
import { postKey } from '../services/postKey.js';
import { contentKeys } from '../services/contentIdentity.js';
import { syncFavoriteTags } from '../services/favoriteTaste.js';
import { getAuthorPool } from '../services/similarArtists.js';

// Arts already put on this page since the app started: a refresh skips them
const shownBefore = new Set();
let refreshes = 0;

const PAGE_SIZE = 30;
const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

export default {
  name: 'ForYouView',
  components: { RecentHidden, AuthorUpdates, SavedSearches, PostGrid, SourceChips, RecommendedPools, TagInput, DescribeSearch },
  data() {
    return { dailyPicks: readDailyPicks(), viewed: new Set(), posts: [], seeds: [], round: 0, emptyRounds: 0, done: false, loading: false, loaded: false, error: '', selectedSources: [], ratingTab: 'all', favTags: [] };
  },
  mounted() { this.reload(); },
  methods: {
    ratingTabs() { const l = useSettingsStore().ratings || ['general']; return l.length > 1 ? ['all', ...l] : []; },
    setRatingTab(t) { this.ratingTab = t; this.reload(); },
    ratingSuffix() {
      const list = useSettingsStore().ratings || ['general'];
      const codes = (this.ratingTab !== 'all' && list.includes(this.ratingTab) ? [this.ratingTab] : list).map(r => RATING_CODES[r]).filter(Boolean);
      return codes.length && codes.length < 4 ? ` rating:${codes.join(',')}` : '';
    },
    /** Keys of everything already opened in the feed or viewer. */
    async loadViewedKeys() {
      try {
        // The same art on another site counts as seen too (same file hash)
        const history = await StorageService.getViewedPosts();
        return new Set([...Object.keys(history), ...Object.values(history).flatMap(e => contentKeys(e && e.data)), ...seenKeys()]);
      } catch { return new Set(); }
    },
    async loadSeeds() {
      let preferences = (await StorageService.getPreferences()) || {};
      if (preferences.useDanbooruFavorites) {
        try { await syncFavoriteTags(); preferences = (await StorageService.getPreferences()) || {}; } catch { /* keep the saved seeds */ }
      }
      const liked = Array.isArray(preferences.likedTags) ? preferences.likedTags : [];
      let learned = [];
      try { learned = await RecommendationSystem.getRecommendedTags(10); } catch { /* no model yet */ }
      const artists = Array.isArray(preferences.favoriteArtists) ? preferences.favoriteArtists : [];
      const fromFavorites = preferences.useDanbooruFavorites && Array.isArray(preferences.favoriteTasteTags) ? preferences.favoriteTasteTags.slice(0, 12) : [];
      // Full AI mode: this page follows the queries the AI wrote
      if (useSettingsStore().aiMode && Array.isArray(preferences.aiQueries) && preferences.aiQueries.length) return [...new Set(preferences.aiQueries)];
      // Only favourite tags: this page searches those tags
      if (useSettingsStore().onlyFavoriteTags && Array.isArray(preferences.favoriteTags) && preferences.favoriteTags.length) return [...new Set(preferences.favoriteTags)];
      // Switched on in the feed settings: this page also sticks to those authors
      if (useSettingsStore().onlyFavoriteAuthors) {
        const { pool } = await getAuthorPool();
        if (pool.length) return [...new Set(pool)];
      }
      // Authors come last so they do not crowd out everything else
      return [...new Set([...liked, ...fromFavorites, ...learned, ...artists.slice(0, 2)])].filter(Boolean);
    },
    async reload(fromButton) {
      try { this.favTags = ((await StorageService.getPreferences()) || {}).favoriteTags || []; } catch { this.favTags = []; }
      // Each tap on "Обновить" starts further along, so other pages come up
      if (fromButton === true) refreshes += 1;
      this.viewed = await this.loadViewedKeys();
      this.posts = []; this.round = refreshes * 4; this.emptyRounds = 0; this.done = false; this.error = ''; this.loaded = false;
      this.seeds = await this.loadSeeds();
      if (!this.seeds.length) { this.loaded = true; return; }
      await this.loadMore();
    },
    async loadMore() {
      if (this.loading || this.done || !this.seeds.length) return;
      this.loading = true;
      const settings = useSettingsStore();
      const blocked = settings.activeBlacklist || [];
      await RecommendationSystem.loadRatedKeys(true);
      let hideChildren = true;
      try { hideChildren = ((await StorageService.getPreferences()) || {}).hideChildPosts !== false; } catch { /* default on */ }
      const queries = buildForYouQueries(this.seeds, this.round, this.ratingSuffix(), { combine: !useSettingsStore().aiMode });
      try {
        const settled = await Promise.allSettled(queries.map(query => BooruService.getPosts({
          tags: query.tags, page: query.page, limit: PAGE_SIZE, skipSort: true, sources: this.selectedSources,
        })));
        if (settled.every(r => r.status === 'rejected')) throw settled[0].reason;
        const seen = new Set(this.posts.map(p => `${p.source}|${p.id}`));
        const fresh = [];
        for (const result of settled) {
          if (result.status !== 'fulfilled') continue;
          for (const p of result.value || []) {
            const key = p && `${p.source}|${p.id}`;
            if (!p || !p.id || seen.has(key)) continue;
            // Not what was already seen: viewed before, or shown on an earlier refresh
            if (this.viewed.has(postKey(p)) || contentKeys(p).some(k => this.viewed.has(k) || shownBefore.has(k) || seen.has(k)) || shownBefore.has(key)) continue;
            if (hideChildren && p.parent_id) continue;
            if (settings.mediaType && !postMatchesMedia(p, settings.mediaType)) continue;
            if (useSettingsStore().onlyFavoriteTags && !hasFavoriteTag(p, this.favTags)) continue;
            if (RecommendationSystem.isRated(p)) continue;
            if (RecommendationSystem.minScore > 0 && Number.isFinite(Number(p.score)) && Number(p.score) < RecommendationSystem.minScore) continue;
            if (blocked.length && (p.tag_string || '').split(' ').some(t => blocked.includes(t))) continue;
            seen.add(key); contentKeys(p).forEach(k => seen.add(k)); fresh.push(p);
          }
        }
        let ranked = fresh;
        try { ranked = await RecommendationSystem.rankPosts(fresh, this.posts.slice(-8), { strong: true }); } catch { /* keep fetch order */ }
        this.posts = [...this.posts, ...ranked];
        for (const p of ranked) { shownBefore.add(`${p.source}|${p.id}`); contentKeys(p).forEach(k => shownBefore.add(k)); }
        this.emptyRounds = fresh.length ? 0 : this.emptyRounds + 1;
        if (this.emptyRounds >= 3) this.done = true;
        this.round += 1;
      } catch (e) {
        this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
      }
      this.loading = false;
      // The first batch of the day becomes today's selection (fixed until tomorrow)
      if (!this.dailyPicks.length && this.posts.length) {
        let prefs = null;
        try { prefs = (await StorageService.getPreferences()) || null; } catch { /* plain order */ }
        this.dailyPicks = saveDailyPicks(this.posts, Date.now(), prefs);
      }
      this.loaded = true;
    },
    onScroll(event) {
      const el = event.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 600) this.loadMore();
    },
    openPick(index) {
      setSearchSession({ posts: this.dailyPicks });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: this.dailyPicks[index].id } });
    },
    quickSearch(tag) {
      if (tag) this.$router.push({ name: 'Browse', query: { tags: tag, title: tag.replace(/_/g, ' ') } });
    },
    open({ post, index }) {
      setSearchSession({ posts: this.posts, loadMore: async () => { await this.loadMore(); return this.posts; } });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post.id } });
    },
  },
};
</script>
