<!--
  Danbooru's lists as in-app pages: pools and favorite groups as cover tiles,
  artists, forum topics, saved searches, the account's tag blacklist.
  Route: /collection/:kind (pools | favgroups | artists | forum | saved |
  blacklist | favorites). Danbooru only.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white" @scroll.passive="onScroll">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <button class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1" @click="back">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </button>
      <h1 class="text-2xl font-bold">{{ titles[kind] || 'Danbooru' }}</h1>
    </div>

    <div class="p-4 space-y-3">
      <p v-if="noDanbooru" class="text-center text-gray-400 py-8">Для этого нужен Danbooru в списке источников (Настройки → Sources).</p>

      <!-- Needs a user name -->
      <form v-else-if="needsName" class="space-y-3" @submit.prevent="saveName">
        <p class="text-sm text-gray-400">Введите имя пользователя Danbooru. Или добавьте логин и API-ключ в настройках источников, чтобы приложение определяло его само.</p>
        <input v-model="nameInput" placeholder="Имя пользователя" class="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white" />
        <button type="submit" class="w-full py-2 rounded bg-pink-600 hover:bg-pink-700 font-medium">Продолжить</button>
      </form>

      <template v-else>
        <!-- Search box for pools and artists -->
        <form v-if="kind === 'pools' || kind === 'artists'" class="flex gap-2" @submit.prevent="search">
          <input v-model="queryInput" :placeholder="kind === 'pools' ? 'Название пула' : 'Имя художника'"
            autocapitalize="off" class="flex-1 min-w-0 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white" />
          <button type="submit" class="px-4 py-2 rounded bg-pink-600 hover:bg-pink-700 text-sm font-medium">Искать</button>
        </form>

        <div v-if="kind === 'pools' || kind === 'favgroups'" class="flex gap-2 text-xs">
          <select v-model="sortBy" class="flex-1 bg-gray-800 rounded-lg px-2 py-1.5">
            <option value="">Порядок сайта</option><option value="most">Больше артов</option><option value="least">Меньше артов</option>
            <option v-if="kind === 'pools'" value="views">Чаще открываю</option><option v-if="kind === 'pools'" value="fav">Сначала ⭐ избранные</option>
          </select>
          <input v-model.number="minPosts" type="number" min="0" class="w-28 bg-gray-800 rounded-lg px-2 py-1.5" placeholder="от … артов" />
        </div>
        <p v-if="error" class="text-center text-red-400 text-sm">{{ error }}</p>

        <p v-if="kind === 'pools' && poolRatingNote" class="text-xs text-gray-400 -mt-1 mb-3">{{ poolRatingNote }}</p>

        <div v-if="kind === 'pools' && favPools.length" class="mb-3">
          <div class="text-sm font-medium mb-1">⭐ Любимые пулы</div>
          <div class="flex gap-2 overflow-x-auto pb-1">
            <button v-for="p in favPools" :key="p.id" class="shrink-0 max-w-[10rem] px-3 py-2 rounded-lg bg-gray-800 text-xs text-left" @click="openPosts(`pool:${p.id}`, p.name, `${p.post_count} постов`)">{{ p.name }}</button>
          </div>
        </div>
        <!-- Cover tiles: pools, favorite groups -->
        <div v-if="kind === 'pools' || kind === 'favgroups'" class="grid grid-cols-2 gap-3">
          <button v-for="item in shownItems" :key="item.id" class="relative text-left bg-gray-800 rounded-lg overflow-hidden" @click="openPosts(`${kind === 'pools' ? 'pool' : 'favgroup'}:${item.id}`, item.name, `${item.post_count} постов`)">
            <div class="aspect-square bg-gray-900 relative">
              <BooruImage v-if="covers[item.id]" :src="covers[item.id]" :alt="item.name" class="w-full h-full object-cover" />
              <span v-if="kind === 'pools'" role="button" class="absolute top-1 right-1 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-lg" @click.stop="starPool(item)">{{ isFav(item.id) ? '⭐' : '☆' }}</span>
            </div>
            <div class="p-2">
              <div class="text-sm font-medium line-clamp-2 break-words">{{ item.name }}</div>
              <div class="text-xs text-gray-400">{{ item.post_count }} постов</div>
            </div>
          </button>
        </div>

        <!-- Artists -->
        <div v-else-if="kind === 'artists'" class="space-y-2">
          <button v-for="item in items" :key="item.name" class="w-full flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3 text-left" @click="openPosts(item.name, item.name.replace(/_/g, ' '), 'Художник')">
            <span class="truncate">{{ item.name.replace(/_/g, ' ') }}</span>
            <span class="text-xs text-gray-400 shrink-0 ml-3">{{ item.count }}</span>
          </button>
        </div>

        <!-- Saved searches -->
        <div v-else-if="kind === 'saved'" class="space-y-2">
          <button v-for="item in items" :key="item.id" class="w-full bg-gray-800 rounded-lg px-4 py-3 text-left break-words" @click="openPosts(item.query, item.query, 'Сохранённый поиск')">{{ item.query }}</button>
        </div>

        <!-- Forum topics, and one topic's posts -->
        <div v-else-if="kind === 'forum' && !topic" class="space-y-2">
          <button v-for="item in items" :key="item.id" class="w-full bg-gray-800 rounded-lg px-4 py-3 text-left" @click="openTopic(item)">
            <div class="text-sm font-medium break-words">{{ item.title }}</div>
            <div class="text-xs text-gray-400">Ответов: {{ item.response_count }}</div>
          </button>
        </div>
        <div v-else-if="kind === 'forum' && topic" class="space-y-3">
          <h2 class="text-lg font-semibold break-words">{{ topic.title }}</h2>
          <div v-for="post in topicPosts" :key="post.id" class="bg-gray-800 rounded-lg p-3 text-sm whitespace-pre-wrap break-words">{{ post.body }}</div>
        </div>

        <!-- Blacklist -->
        <div v-else-if="kind === 'blacklist'" class="space-y-3">
          <p v-if="blacklistLines.length" class="text-xs text-gray-400">Чёрный список вашего аккаунта Danbooru. Одиночные теги можно перенести в чёрный список приложения.</p>
          <div v-for="line in blacklistLines.filter(l => !importable.includes(l))" :key="line" class="bg-gray-800 rounded-lg px-4 py-2 text-sm break-words">{{ line }}</div>
          <div v-if="importable.length" class="space-y-2">
            <p class="text-xs text-gray-400">Отметьте, какие теги перенести. ai_generated, guro и coprophagia по умолчанию выключены.</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="tag in importable"
                :key="tag"
                class="px-3 py-1 rounded-full text-sm border"
                :class="isOff(tag) ? 'border-gray-600 text-gray-400' : 'bg-pink-600 border-pink-600 text-white'"
                @click="toggleTag(tag)"
              >{{ tag }}</button>
            </div>
          </div>
          <button v-if="selectedImport.length" class="w-full py-2 rounded bg-pink-600 hover:bg-pink-700 font-medium" @click="importBlacklist">Добавить {{ selectedImport.length }} тег(ов) в приложение</button>
          <p v-if="imported" class="text-center text-green-400 text-sm">{{ imported }}</p>
        </div>

        <p v-if="loading" class="text-center text-gray-400 py-4">Загрузка…</p>
        <p v-else-if="loaded && !error && isEmpty" class="text-center text-gray-400 py-8">Здесь пока пусто</p>
      </template>
    </div>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';
import { poolRatingCodes } from '../services/BooruAdapters';
import BooruImage from '../components/BooruImage.vue';
import { useSettingsStore } from '../stores/settings';
import { resolveUserName, setSavedName } from '../services/danbooruUser.js';
import { profileKey } from '../services/profileKey.js';
import { loadPoolViews, bumpPoolView } from '../services/poolViews.js';
import { loadFavPools, toggleFavPool } from '../services/favoritePools.js';

const TITLES = {
  pools: 'Пулы', favgroups: 'Избранные сборники', artists: 'Художники', forum: 'Форум',
  saved: 'Поисковые запросы', blacklist: 'Чёрный список тегов', favorites: 'Избранные',
};

const LIST_CACHE = new Map();
const DISK_KEY = () => profileKey('booru-list-cache');
const DISK_TTL = 7 * 24 * 3600 * 1000;
function diskLoad(key) {
  try { const all = JSON.parse(localStorage.getItem(DISK_KEY()) || '{}') || {}; const e = all[key]; return e && Date.now() - e.at < DISK_TTL ? e : null; } catch { return null; }
}
function diskSave(key, entry) {
  try {
    const all = JSON.parse(localStorage.getItem(DISK_KEY()) || '{}') || {};
    const slim = { at: Date.now(), page: entry.page, done: entry.done, y: entry.y, covers: entry.covers, empty: entry.empty,
      items: entry.items.slice(0, 400).map(i => ({ id: i.id, name: i.name, post_count: i.post_count, post_ids: Array.isArray(i.post_ids) ? i.post_ids.slice(0, 3) : [], category: i.category })) };
    all[key] = slim;
    const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, 4); // keep the latest four lists
    const kept = {}; keys.forEach(k => { kept[k] = all[k]; });
    localStorage.setItem(DISK_KEY(), JSON.stringify(kept));
  } catch { /* full or blocked: the in-memory copy still works */ }
}

export default {
  name: 'CollectionView',
  components: { BooruImage },
  data() {
    return {
      favPools: loadFavPools(), sortBy: '', minPosts: null, poolViews: loadPoolViews(),
      titles: TITLES, adapter: null, noDanbooru: false, needsName: false, nameInput: '', userName: '',
      items: [], covers: {}, empty: {}, page: 1, done: false, loading: false, loaded: false, error: '',
      queryInput: '', query: '', topic: null, topicPosts: [], blacklistLines: [], imported: '',
      switchedOff: ['ai_generated', 'guro', 'coprophagia'],
    };
  },
  computed: {
    shownItems() {
      let list = (this.items || []).filter(x => !this.empty[x.id]).filter(x => !(this.minPosts > 0) || Number(x.post_count || 0) >= this.minPosts);
      const n = x => Number(x.post_count || 0);
      if (this.sortBy === 'most') list = [...list].sort((a, b) => n(b) - n(a));
      else if (this.sortBy === 'least') list = [...list].sort((a, b) => n(a) - n(b));
      else if (this.sortBy === 'views') list = [...list].sort((a, b) => (this.poolViews[b.id] || 0) - (this.poolViews[a.id] || 0));
      else if (this.sortBy === 'fav') list = [...list].sort((a, b) => Number(this.isFav(b.id)) - Number(this.isFav(a.id)));
      return list;
    },
    poolRatingNote() {
      const codes = poolRatingCodes(useSettingsStore().ratings);
      return codes ? `Показаны пулы с рейтингами: ${codes.toUpperCase().replace(/,/g, ', ')}. Меняется в настройках рейтингов.` : '';
    },
    kind() { return this.$route.params.kind; },
    isEmpty() {
      if (this.kind === 'blacklist') return !this.blacklistLines.length;
      if (this.kind === 'forum' && this.topic) return !this.topicPosts.length;
      return !this.items.length;
    },
    selectedImport() { return this.importable.filter(tag => !this.switchedOff.includes(tag)); },
    importable() {
      const current = new Set(useSettingsStore().blacklistTags || []);
      return [...new Set(this.blacklistLines.map(l => l.trim()).filter(l => /^[^\s:~-][^\s:]*$/.test(l) && !current.has(l)))];
    },
  },
  async mounted() {
    this.adapter = await BooruService.danbooru();
    if (!this.adapter) { this.noDanbooru = true; return; }
    if (this.kind === 'favgroups' || this.kind === 'favorites') {
      this.userName = await resolveUserName();
      if (!this.userName) { this.needsName = true; return; }
    }
    this.start(false);
  },
  beforeUnmount() { this.saveCache(); },
  methods: {
    starPool(item) { toggleFavPool(item); this.favPools = loadFavPools(); },
    isFav(id) { return this.favPools.some(p => String(p.id) === String(id)); },
    back() { this.topic ? (this.topic = null) : this.$router.back(); },
    saveName() {
      const name = this.nameInput.trim();
      if (!name) return;
      setSavedName(name);
      this.userName = name; this.needsName = false;
      this.start();
    },
    search() { this.query = this.queryInput.trim(); this.start(); },
    cacheKey() { return `${this.kind}|${this.query}|${(useSettingsStore().ratings || []).join(',')}|${this.userName || ''}`; },
    saveCache() { if (this.kind === 'pools' || this.kind === 'favgroups') { const e = { items: this.items, covers: this.covers, empty: this.empty, page: this.page, done: this.done, y: window.scrollY || 0 }; LIST_CACHE.set(this.cacheKey(), e); diskSave(this.cacheKey(), e); } },
    async start(fresh = true) {
      const hit = !fresh && (LIST_CACHE.get(this.cacheKey()) || diskLoad(this.cacheKey()));
      if (hit && hit.items.length) {
        this.items = hit.items; this.covers = hit.covers; this.empty = hit.empty || {}; this.page = hit.page; this.done = hit.done; this.loaded = true; this.error = '';
        this.$nextTick(() => window.scrollTo(0, hit.y || 0));
        return;
      }
      this.items = []; this.covers = {}; this.empty = {}; this.page = 1; this.done = false; this.error = ''; this.loaded = false;
      if (this.kind === 'favorites') {
        this.$router.replace({ name: 'Browse', query: { tags: `fav:${this.userName}`, title: 'Избранные', sub: this.userName, dan: '1' } });
        return;
      }
      await this.loadMore();
    },
    async loadMore() {
      if (this.loading || this.done || !this.adapter) return;
      this.loading = true;
      try {
        const a = this.adapter;
        if (this.kind === 'pools') this.add(await a.listPools({ query: this.query, page: this.page, ratings: useSettingsStore().ratings }), 20);
        else if (this.kind === 'favgroups') this.add(await a.listFavoriteGroups({ creator: this.userName, page: this.page }), 20);
        else if (this.kind === 'forum') this.add(await a.listForumTopics({ page: this.page }), 30);
        else if (this.kind === 'artists') {
          if (this.query) { this.items = await a.searchArtists(this.query); }
          this.done = true;
        } else if (this.kind === 'saved') {
          if (!a.isSignedIn) this.error = 'Для сохранённых поисков нужны логин и API-ключ Danbooru (Настройки → Sources).';
          else this.items = await a.listSavedSearches();
          this.done = true;
        } else if (this.kind === 'blacklist') {
          if (!a.isSignedIn) this.error = 'Для чёрного списка нужны логин и API-ключ Danbooru (Настройки → Sources).';
          else {
            const user = await a.getUserProfile();
            this.blacklistLines = String((user && user.blacklisted_tags) || '').split('\n').map(l => l.trim()).filter(Boolean);
          }
          this.done = true;
        }
      } catch (e) {
        this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e);
        this.done = true;
      }
      this.loading = false;
      this.loaded = true;
      this.saveCache();
    },
    add(list, pageSize) {
      if (list.length < pageSize) this.done = true;
      const known = new Set(this.items.map(i => i.id));
      this.items = [...this.items, ...list.filter(i => !known.has(i.id))];
      this.page += 1;
      this.loadCovers(list);
    },
    // One request for the first post of every tile in the batch
    async loadCovers(list) {
      const ids = [...new Set(list.flatMap(i => (Array.isArray(i.post_ids) ? i.post_ids.slice(0, 10) : [])))];
      if (!ids.length) return;
      try {
        const settings = useSettingsStore();
        const allowed = new Set((settings.ratings || ['general']).map(r => ({ general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' })[r]).filter(Boolean));
        // Blocked tags count as "no art": a post with any blacklisted tag does not fit the pool
        const blocked = new Set((settings.activeBlacklist || []).map(t => String(t).trim().toLowerCase()).filter(Boolean));
        const fits = p => (!allowed.size || allowed.has(String(p.rating || '').charAt(0).toLowerCase()))
          && !String(p.tag_string || '').split(/\s+/).some(t => blocked.has(t.toLowerCase()));
        const byId = new Map();
        for (let i = 0; i < ids.length; i += 100) {
          const chunk = ids.slice(i, i + 100);
          const posts = await this.adapter.getPosts({ tags: `id:${chunk.join(',')}`, page: 1, limit: chunk.length, skipSort: true });
          for (const p of posts) if (fits(p)) byId.set(Number(p.id), p.preview_file_url || p.file_url);
        }
        const next = { ...this.covers }; const emp = { ...this.empty };
        for (const item of list) {
          if (!Array.isArray(item.post_ids) || !item.post_ids.length) continue;
          const first = item.post_ids.slice(0, 10).map(Number).find(id => byId.has(id));
          if (first) next[item.id] = byId.get(first);
          else if (item.post_ids.length <= 10) emp[item.id] = true; // every art is already counted: none fits
        }
        this.covers = next; this.empty = emp;
      } catch { /* tiles without a cover are still usable */ }
    },
    openPosts(tags, title, sub) {
      this.saveCache();
      const pm = /^pool:(\d+)$/.exec(String(tags)); if (pm) { this.poolViews = bumpPoolView(pm[1]); }
      this.$router.push({ name: 'Browse', query: { tags, title, sub, dan: '1', tabs: /^(pool|favgroup):/.test(tags) ? '0' : '1' } });
    },
    async openTopic(item) {
      this.topic = item; this.topicPosts = []; this.loading = true;
      try { this.topicPosts = await this.adapter.listForumPosts(item.id); }
      catch (e) { this.error = 'Не удалось загрузить: ' + (e && e.message ? e.message : e); }
      this.loading = false;
    },
    isOff(tag) { return this.switchedOff.includes(tag); },
    toggleTag(tag) {
      this.switchedOff = this.isOff(tag) ? this.switchedOff.filter(t => t !== tag) : [...this.switchedOff, tag];
    },
    importBlacklist() {
      const settings = useSettingsStore();
      const merged = [...new Set([...(settings.blacklistTags || []), ...this.selectedImport])];
      settings.updateSettings({ blacklistTags: merged });
      this.imported = 'Добавлено';
    },
    onScroll(event) {
      if (this.topic || !['pools', 'favgroups', 'forum'].includes(this.kind)) return;
      const el = event.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 600) this.loadMore();
    },
  },
};
</script>
