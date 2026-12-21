<!--
  "Collections for you": Danbooru pools that contain posts with the user's
  favourite tags (and the chosen ratings). Shown on the For you page.
-->
<template>
  <section v-if="pools.length" class="px-4 mb-4" data-recommended-pools>
    <h2 class="text-lg font-semibold mb-2">📚 Сборники для вас</h2>
    <div class="flex gap-3 overflow-x-auto pb-2">
      <button v-for="(pool, i) in pools" :key="pool.id" class="pop-in press shrink-0 w-32 text-left bg-gray-800 rounded-lg overflow-hidden" :style="{ animationDelay: Math.min(i, 8) * 50 + 'ms' }" @click="open(pool)">
        <div class="aspect-square bg-gray-900">
          <BooruImage v-if="covers[pool.id]" :src="covers[pool.id]" :alt="pool.name" class="w-full h-full object-cover" />
        </div>
        <div class="p-2">
          <div class="text-xs font-medium line-clamp-2 break-words">{{ pool.name }}</div>
          <div class="text-[10px] text-gray-400">{{ pool.post_count }} постов · {{ pool.seed }}</div>
        </div>
      </button>
    </div>
  </section>
</template>

<script>
import BooruService from '../services/BooruService';
import BooruImage from './BooruImage.vue';
import { useSettingsStore } from '../stores/settings';

const SEEDS_USED = 4;
const MAX_POOLS = 12;

export default {
  name: 'RecommendedPools',
  components: { BooruImage },
  props: { seeds: { type: Array, default: () => [] } },
  data() { return { pools: [], covers: {}, adapter: null }; },
  watch: {
    seeds() { this.load(); },
  },
  mounted() { this.load(); },
  methods: {
    async load() {
      this.pools = []; this.covers = {};
      const seeds = this.seeds.filter(Boolean).slice(0, SEEDS_USED);
      if (!seeds.length) return;
      try {
        this.adapter = await BooruService.danbooru();
        if (!this.adapter) return;
        const ratings = useSettingsStore().ratings;
        const settled = await Promise.allSettled(seeds.map(seed => this.adapter.listPools({ tagMatch: seed, ratings, limit: 6 })
          .then(rows => rows.map(row => ({ ...row, seed })))));
        const seen = new Set();
        const merged = [];
        // Take them round-robin so every seed gets a say
        const lists = settled.filter(r => r.status === 'fulfilled').map(r => r.value);
        for (let i = 0; merged.length < MAX_POOLS && lists.some(l => i < l.length); i++) {
          for (const list of lists) {
            const pool = list[i];
            if (pool && !seen.has(pool.id) && merged.length < MAX_POOLS) { seen.add(pool.id); merged.push(pool); }
          }
        }
        this.pools = merged;
        this.loadCovers(merged);
      } catch { /* the section just stays hidden */ }
    },
    async loadCovers(list) {
      const ids = list.map(p => Array.isArray(p.post_ids) ? p.post_ids[0] : null).filter(Boolean);
      if (!ids.length) return;
      try {
        const posts = await this.adapter.getPosts({ tags: `id:${ids.join(',')}`, page: 1, limit: ids.length, skipSort: true });
        const byId = new Map(posts.map(p => [Number(p.id), p.preview_file_url || p.file_url]));
        const next = {};
        for (const pool of list) {
          const url = byId.get(Number(pool.post_ids && pool.post_ids[0]));
          if (url) next[pool.id] = url;
        }
        this.covers = next;
      } catch { /* tiles without a cover are still usable */ }
    },
    open(pool) {
      this.$router.push({ name: 'Browse', query: { tags: `pool:${pool.id}`, title: pool.name, sub: `${pool.post_count} постов`, dan: '1', tabs: '0' } });
    },
  },
};
</script>
