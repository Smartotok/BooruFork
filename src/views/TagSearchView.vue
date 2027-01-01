<!--
  Tag search, like Danbooru's posts page: type a tag, pick the exact one from
  the suggestions, and get a grid of matching arts. Tapping one opens it in
  the post viewer. Searches every active source, or just the ones picked.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white" @scroll.passive="onScroll">
    <MassDownloadSheet v-if="showMass" :tags="tags.filter(t => !t.startsWith('-'))" @close="showMass = false" />
    <div v-if="showAiTiles" class="fixed inset-0 z-50 bg-gray-900 flex flex-col text-white">
      <div class="flex items-center justify-between p-4"><h2 class="text-lg font-bold">✨ ИИ подборка</h2><button class="px-3 py-1 rounded-lg bg-gray-700 text-sm" @click="showAiTiles = false">Закрыть</button></div>
      <AiTiles />
    </div>
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link to="/profile" class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Поиск</h1>
    </div>

    <div class="p-4 space-y-3">
      <button type="button" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 font-semibold text-sm" @click="showAiTiles = true">✨ ИИ подборка для вас</button>
      <div class="flex gap-2 overflow-x-auto" data-search-kinds>
        <button
          v-for="kind in kinds"
          :key="kind.id"
          type="button"
          class="shrink-0 px-3 py-1.5 rounded-full text-sm border transition-colors"
          :class="kind.id === kindId ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-300'"
          @click="kindId = kind.id"
        >{{ kind.label }}</button>
      </div>
      <TagInput :key="kindId" :category="kindId" :placeholder="currentKind.placeholder" button-label="Искать" @submit="addTag" />
      <button v-if="tags.length" type="button" class="w-full py-2 rounded-xl bg-gray-800 text-sm text-pink-300" @click="saveThisSearch">{{ savedNote || '⭐ Сохранить этот поиск (будет на странице «Для вас»)' }}</button>
      <SourceChips v-model="selectedSources" @update:model-value="tags.length && search()" />
      <button v-if="searchArtist" type="button" class="w-full py-2 rounded-xl bg-pink-700 text-sm" @click="followArtist">{{ followedNote || "＋ Подписаться на " + searchArtist }}</button>
      <button type="button" class="w-full py-2 rounded-xl bg-gray-800 text-sm text-gray-200" @click="showMass = true">⬇ Массовая загрузка</button>
      <div class="flex flex-wrap gap-2">
        <button v-for="tag in tags" :key="tag" class="px-3 py-1 rounded-full bg-pink-600/20 text-pink-300 text-sm" @click="removeTag(tag)">{{ tag }} ✕</button>
      </div>
      <div v-if="tags.length" class="flex gap-2 items-center text-xs text-gray-300">
        <span>Порядок:</span>
        <button v-for="o in sorts" :key="o.id" type="button" class="px-2.5 py-1 rounded-full border" :class="o.id === sortId ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600'" @click="setSort(o.id)">{{ o.label }}</button>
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
import SourceChips from '../components/SourceChips.vue';
import AiTiles from '../components/AiTiles.vue';
import MassDownloadSheet from '../components/MassDownloadSheet.vue';
import { useSettingsStore } from '../stores/settings';
import { splitSearchTags, matchesLocalTags } from '../services/tagLimit.js';
import { filterBrowsePosts } from '../services/searchFilters.js';
import { contentKeys, excludeDuplicateContent } from '../services/contentIdentity.js';
import StorageService from '../services/StorageService';
import { withSaved } from '../services/savedSearches.js';
import { setSearchSession, takePendingSearch } from '../services/searchSession.js';
import { getActiveProfile } from '../services/ProfileService.js';

// Search tags, kind and chosen sources are remembered per profile
const stateKey = () => { try { return `booru-search-state:${getActiveProfile().id}`; } catch { return 'booru-search-state'; } };
const loadState = () => { try { return JSON.parse(localStorage.getItem(stateKey()) || 'null'); } catch { return null; } };
const saveState = v => { try { localStorage.setItem(stateKey(), JSON.stringify(v)); } catch { /* ignore */ } };

const PAGE_SIZE = 40;
const SORTS = [{ id: 'new', label: 'Новые' }, { id: 'score', label: 'По счёту' }, { id: 'random', label: 'Случайные' }];
const RATING_CODES = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };

const SEARCH_KINDS = [
  { id: '', label: 'Все теги', placeholder: 'Тег, например hatsune_miku' },
  { id: 'character', label: 'Персонажи', placeholder: 'Персонаж, например hatsune_miku' },
  { id: 'artist', label: 'Авторы', placeholder: 'Автор, например kantoku' },
  { id: 'copyright', label: 'Франшизы', placeholder: 'Франшиза, например vocaloid' },
];

// The last search, kept while the viewer is open so Back returns to it
let last = null;

export default {
  name: 'TagSearchView',
  components: { PostGrid, TagInput, SourceChips, AiTiles, MassDownloadSheet },
  data() {
    return {
      followedNote: '', sorts: SORTS, kindId: '', kinds: SEARCH_KINDS, tags: [], posts: [], page: 1, done: false, loading: false, searched: false, error: '', selectedSources: [], sortId: 'new', showAiTiles: false, showMass: false, savedNote: '' };
  },
  mounted() {
    const wanted = takePendingSearch();
    if (wanted) { this.kindId = ''; this.tags = wanted; this.search(); return; }
    if (last) {
      const { vm, scroll, ...rest } = last;
      // The viewer may have loaded more arts through this screen's old instance
      Object.assign(this, rest, vm ? { posts: vm.posts, page: vm.page, done: vm.done } : {});
      const restore = () => { if (this.$el && this.$el.scrollTo) this.$el.scrollTo(0, scroll || 0); };
      this.$nextTick(() => { restore(); setTimeout(restore, 120); });
      return;
    }
    const saved = loadState();
    if (saved && Array.isArray(saved.tags) && saved.tags.length) {
      this.kindId = saved.kindId || '';
      this.tags = saved.tags;
      this.selectedSources = Array.isArray(saved.selectedSources) ? saved.selectedSources : [];
      this.sortId = saved.sortId || 'new';
      this.search();
    } else if (saved) {
      this.kindId = saved.kindId || '';
      this.selectedSources = Array.isArray(saved.selectedSources) ? saved.selectedSources : [];
    }
  },
  watch: {
    tags() { this.persist(); },
    kindId() { this.persist(); },
    selectedSources() { this.persist(); },
  },
  beforeUnmount() {
    last = { vm: this, scroll: this.$el && this.$el.scrollTop, tags: this.tags, posts: this.posts, page: this.page, done: this.done, searched: this.searched, selectedSources: this.selectedSources, sortId: this.sortId, kindId: this.kindId };
  },
  computed: {
    searchArtist() { const t = (this.tags || []).find(x => /^artist:/i.test(x)); return t ? t.replace(/^artist:/i, '').trim() : ''; },
    currentKind() { return SEARCH_KINDS.find(k => k.id === this.kindId) || SEARCH_KINDS[0]; },
  },
  methods: {
    async followArtist() {
      if (!this.searchArtist) return;
      try {
        const prefs = (await StorageService.getPreferences()) || {};
        const list = Array.isArray(prefs.favoriteArtists) ? prefs.favoriteArtists : [];
        if (list.includes(this.searchArtist)) { this.followedNote = 'Уже в подписках'; return; }
        await StorageService.storePreferences({ favoriteArtists: [...list, this.searchArtist].slice(0, 50) });
        this.followedNote = 'Подписка добавлена';
      } catch { this.followedNote = 'Не удалось подписаться'; }
    },
    async saveThisSearch() {
      try {
        const prefs = (await StorageService.getPreferences()) || {};
        await StorageService.storePreferences({ savedSearches: withSaved(prefs.savedSearches || [], this.tags.join(' ')) });
        this.savedNote = '✅ Сохранено';
      } catch { this.savedNote = 'Не удалось сохранить'; }
      setTimeout(() => { this.savedNote = ''; }, 2000);
    },
    persist() { saveState({ kindId: this.kindId, tags: this.tags, selectedSources: this.selectedSources, sortId: this.sortId }); },
    setSort(id) { this.sortId = id; this.persist(); this.search(); },
    addTag(tag) {
      if (!this.tags.includes(tag)) this.tags = [...this.tags, tag];
      // A pasted list adds several tags in a row: search once afterwards
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.search(), 0);
    },
    removeTag(tag) {
      this.tags = this.tags.filter(t => t !== tag);
      if (this.tags.length) this.search();
      else { this.posts = []; this.searched = false; }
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
    orderTag() { return this.sortId === 'score' ? ['order:score'] : this.sortId === 'random' ? ['order:random'] : []; },
    /** Tags for the server (at most 2 for free Danbooru accounts) and the rest for local checking. */
    searchParts() {
      const ratings = useSettingsStore().ratings || ['general'];
      const codes = ratings.map(r => RATING_CODES[r]).filter(Boolean);
      const all = [...this.tags, ...(codes.length && codes.length < 4 ? [`rating:${codes.join(',')}`] : [])];
      const plainCount = this.tags.filter(t => !/^[-~]/.test(t)).length;
      if (plainCount <= 2 && all.length <= 2) return { server: [...all, ...this.orderTag()].join(' '), local: [] };
      const { server, local } = splitSearchTags(this.tags);
      const rating = all.length > this.tags.length ? [all[all.length - 1]] : [];
      return { server: [...server, ...this.orderTag()].join(' '), local: [...local, ...rating] };
    },
    async loadMore() {
      if (this.loading || this.done || !this.tags.length) return;
      this.loading = true;
      try {
        const parts = this.searchParts();
        // With locally checked tags a page may keep few arts: take up to 6 pages until there are enough
        for (let round = 0; round < (parts.local.length ? 6 : 1); round++) {
          const batch = await BooruService.getPosts({
            tags: parts.server, page: this.page, limit: PAGE_SIZE, skipSort: true, sources: this.selectedSources,
          });
          if (!batch || batch.length === 0) { this.done = true; break; }
          // Same file on two boorus (same md5) is shown once
          const seen = new Set(this.posts.flatMap(p => [`${p.source}|${p.id}`, ...contentKeys(p)]));
          const fresh = excludeDuplicateContent(await filterBrowsePosts(batch.filter(p => matchesLocalTags(p, parts.local))), seen);
          this.posts = [...this.posts, ...fresh];
          this.page += 1;
          if (this.posts.length >= 12 && fresh.length) break;
        }
      } catch (e) {
        this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
      }
      this.loading = false;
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
