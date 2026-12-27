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
    <p v-if="!rows.length" class="text-xs text-gray-500">Пока никого. Без записи доля не ограничена.</p>
    <div v-for="r in rows" :key="r[0]" class="flex items-center gap-2 text-sm">
      <span class="flex-1 truncate">⭐ {{ r[0] }}</span>
      <input :value="r[1]" type="number" min="1" max="100" class="w-16 bg-gray-800 rounded-lg px-2 py-1 text-sm" @change="edit(r[0], $event.target.value)" /> %
      <button class="px-2 py-1 rounded-lg bg-gray-800 text-red-300" @click="remove(r[0])">✕</button>
    </div>
  </div>
</template>

<script>
import { loadShare, setShare } from '../services/favoriteShare.js';
import { refreshFavMarks } from '../services/favMarks.js';
export default {
  name: 'FavoriteShareCard',
  data() { return { kind: 'artists', kinds: [['artists', 'Авторы'], ['tags', 'Теги']], name: '', pct: 10, share: loadShare() }; },
  computed: { rows() { return Object.entries(this.share[this.kind] || {}); } },
  methods: {
    sync() { this.share = loadShare(); refreshFavMarks(true); },
    add() { if (!this.name.trim()) return; setShare(this.kind, this.name, this.pct || 10); this.name = ''; this.sync(); },
    edit(k, v) { setShare(this.kind, k, v); this.sync(); },
    remove(k) { setShare(this.kind, k, 0); this.sync(); },
  },
};
</script>
