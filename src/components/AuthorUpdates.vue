<!-- New arts from favorite authors, checked on demand -->
<template>
  <div v-if="authors.length" class="px-4 mt-3">
    <div class="flex items-center justify-between mb-1">
      <div class="text-sm font-semibold">🖌️ Новое у любимых авторов</div>
      <button class="text-xs px-2 py-1 rounded bg-gray-800" :disabled="busy" @click="check">{{ busy ? 'Проверяю…' : 'Проверить' }}</button>
    </div>
    <div class="flex flex-wrap gap-2">
      <button v-for="a in rows" :key="a.name" class="pop-in press px-3 py-1 rounded-full text-sm border" :class="a.count ? 'bg-pink-700 border-pink-400' : 'bg-gray-800 border-gray-700'" @click="open(a.name)">
        {{ a.name.replace(/_/g, ' ') }}<span v-if="a.count"> · +{{ a.count }}</span>
      </button>
    </div>
    <p v-if="note" class="text-xs text-gray-400 mt-1">{{ note }}</p>
  </div>
</template>
<script>
import StorageService from '../services/StorageService';
import BooruService from '../services/BooruService';
import { countNew, MAX_AUTHORS } from '../services/authorUpdates.js';
export default {
  name: 'AuthorUpdates',
  data() { return { authors: [], rows: [], seen: {}, busy: false, note: '' }; },
  async mounted() {
    const prefs = (await StorageService.getPreferences()) || {};
    this.authors = (prefs.favoriteArtists || []).slice(0, MAX_AUTHORS);
    this.seen = prefs.authorLastSeen || {};
    this.rows = this.authors.map(name => ({ name, count: 0 }));
  },
  methods: {
    async check() {
      this.busy = true; this.note = '';
      const seen = { ...this.seen };
      const rows = [];
      for (const name of this.authors) {
        try {
          const posts = await BooruService.getPosts({ tags: name, limit: 10, page: 1, skipSort: true });
          const r = countNew(posts, seen[name]);
          rows.push({ name, count: r.count });
          this.pending = { ...(this.pending || {}), [name]: r.newest };
        } catch { rows.push({ name, count: 0 }); }
      }
      this.rows = rows;
      this.note = rows.some(r => r.count) ? 'Нажмите на автора, чтобы посмотреть. После просмотра счётчик сбросится.' : 'Новых артов пока нет (первая проверка запоминает текущее состояние).';
      // The first check only records where each author is now
      this.seen = { ...seen, ...Object.fromEntries(Object.entries(this.pending || {}).filter(([n]) => !seen[n])) };
      await StorageService.storePreferences({ authorLastSeen: this.seen });
      this.busy = false;
    },
    async open(name) {
      const row = this.rows.find(r => r.name === name);
      if (row && row.count && this.pending && this.pending[name]) {
        this.seen = { ...this.seen, [name]: this.pending[name] };
        await StorageService.storePreferences({ authorLastSeen: this.seen });
      }
      this.$router.push({ name: 'Browse', query: { tags: name, title: name.replace(/_/g, ' ') } });
    },
  },
};
</script>
