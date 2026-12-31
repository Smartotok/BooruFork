<template>
  <div class="bf-card p-4 space-y-3">
    <h2 class="text-lg font-medium text-amber-300">⭐ Любимые авторы и теги</h2>
    <p class="text-xs text-gray-400">Для каждого можно задать, сколько процентов ленты он может занимать самое большее (например, 10% — не больше одного арта из десяти). Лишние арты уходят в конец, а не пропадают.</p>
    <div class="flex gap-2">
      <button v-for="k in kinds" :key="k[0]" class="flex-1 py-2 rounded-xl text-sm border" :class="kind === k[0] ? 'bg-amber-600 border-amber-400 text-white' : 'bg-gray-900 border-gray-700 text-gray-300'" @click="kind = k[0]">{{ k[1] }}</button>
    </div>
    <div class="flex gap-2">
      <input v-model="name" class="min-w-0 flex-1 bg-gray-800 rounded-lg px-3 py-2 text-sm" :placeholder="kind === 'artists' ? 'Имя автора (как в тегах)' : 'Тег'" autocapitalize="off" @keyup.enter="add" />
      <input v-model.number="pct" type="number" min="1" max="100" class="w-20 bg-gray-800 rounded-lg px-2 py-2 text-sm" placeholder="%" />
      <button class="px-3 py-2 rounded-lg bg-amber-600 text-sm" @click="add">＋</button>
    </div>
    <div class="space-y-1">
    <button v-if="rows.length > 6" class="w-full py-1 rounded-lg bg-gray-800 text-gray-300 text-xs" @click="showAll = !showAll">{{ showAll ? 'Свернуть' : 'Показать все (' + rows.length + ')' }}</button>
    <p v-if="!rows.length" class="text-xs text-gray-500">Пока никого. Любимые авторы и теги появятся здесь сами.</p>
    <div v-for="name in shownRows" :key="name" class="bg-gray-900/60 rounded-lg px-2 py-1">
      <button class="w-full flex items-center gap-2 text-xs text-left py-0.5" @click="toggle(name)">
        <span class="flex-1 truncate">⭐ {{ name.replace(/_/g, ' ') }}</span>
        <span class="text-amber-300">{{ label(name) }}</span>
      </button>
      <div v-if="opened === name" class="mt-1 space-y-1">
        <input type="range" min="0.1" max="100" step="0.1" :value="pctOf(name)" class="w-full" @input="draft = Number($event.target.value)" @change="edit(name, draft)" />
        <input type="range" min="-100" max="100" step="1" :value="weightOf(name)" class="w-full" @change="editWeight(name, $event.target.value)" />
        <div class="text-xs text-gray-400">вес {{ weightOf(name) }}: {{ weightText(weightOf(name)) }}</div>
        <div class="flex items-center gap-2 text-xs">
          <span class="flex-1 text-gray-400">не больше {{ Math.round(pctOf(name) * 10) / 10 }}% арта в порции ленты</span>
          <button class="px-2 py-1 rounded-lg bg-gray-800 text-gray-300" @click="edit(name, 100)">без ограничения</button>
          <button class="px-2 py-1 rounded-lg bg-gray-800 text-red-300" @click="remove(name)">убрать</button>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script>
import { loadShare, setShare, loadWeight, setWeight, weightCapPct } from '../services/favoriteShare.js';
import { refreshFavMarks } from '../services/favMarks.js';
import StorageService from '../services/StorageService.js';
export default {
  name: 'FavoriteShareCard',
  data() { return { showAll: false, kind: 'artists', kinds: [['artists', 'Авторы'], ['tags', 'Теги']], name: '', pct: 10, share: loadShare(), weight: loadWeight(), favs: { artists: [], tags: [] }, opened: '', draft: 10 }; },
  async mounted() {
    try {
      const prefs = (await StorageService.getPreferences()) || {};
      this.favs = {
        artists: [...(prefs.favoriteArtists || [])],
        tags: [...new Set([...(prefs.likedTags || []), ...(prefs.boostedTags || [])])],
      };
    } catch { /* show what is saved */ }
  },
  computed: {
    shownRows() { return this.showAll ? this.rows : this.rows.slice(0, 6); },
    // Every favourite shows up straight away, with or without a limit; saved limits come first
    rows() {
      const saved = [...new Set([...Object.keys(this.share[this.kind] || {}), ...Object.keys(this.weight[this.kind] || {})])];
      const all = [...saved, ...(this.favs[this.kind] || []).map(n => String(n).trim().toLowerCase())];
      return [...new Set(all)].filter(Boolean);
    },
  },
  methods: {
    sync() { this.share = loadShare(); this.weight = loadWeight(); refreshFavMarks(true); },
    weightOf(name) { return (this.weight[this.kind] || {})[name] || 0; },
    editWeight(name, v) { this.weight = setWeight(this.kind, name, v); refreshFavMarks(true); },
    weightText(w) { if (w < 0) return `показывать примерно ${Math.round(weightCapPct(w) * 10) / 10}% арта`; if (w > 0) return 'ставить в начало порции'; return 'обычный вес'; },
    add() { if (!this.name.trim()) return; setShare(this.kind, this.name, this.pct || 10); this.name = ''; this.sync(); },
    edit(k, v) { setShare(this.kind, k, Number(v) >= 100 ? 0 : v); this.sync(); },
    remove(k) { setShare(this.kind, k, 0); this.opened = ''; this.sync(); },
    toggle(name) { this.opened = this.opened === name ? '' : name; this.draft = this.pctOf(name); },
    pctOf(name) { return (this.share[this.kind] || {})[name] || 100; },
    label(name) { const v = (this.share[this.kind] || {})[name]; return v ? `${Math.round(v * 10) / 10}%` : 'без ограничения'; },
  },
};
</script>
