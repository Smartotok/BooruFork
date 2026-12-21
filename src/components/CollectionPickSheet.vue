<!-- "⋯" → "В коллекцию…": tick the collections the open art belongs to, or start a new one -->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[65] flex flex-col justify-end" role="dialog" aria-modal="true">
      <div class="sheet-backdrop absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="sheet-panel relative bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl flex flex-col text-white mx-2" style="max-height: 70dvh; margin-bottom: calc(env(safe-area-inset-bottom, 0px) + 64px)" @touchstart.stop @touchmove.stop @touchend.stop @wheel.stop>
        <div class="shrink-0 flex items-center justify-between px-4 pt-4 pb-2">
          <h2 class="text-lg font-semibold">📁 В коллекцию</h2>
          <button class="px-2 py-1 text-gray-300" @click="$emit('close')">✕</button>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3" style="touch-action: pan-y">
          <p v-if="!list.length" class="text-sm text-gray-400 mb-2">Коллекций пока нет. Создайте первую ниже, например «Обои» или «Потом».</p>
          <button v-for="(c, i) in list" :key="c.id" class="sheet-item press w-full flex items-center justify-between gap-3 px-3 py-3 mb-1 rounded-xl bg-gray-800 text-left" :style="{ animationDelay: Math.min(i, 10) * 25 + 'ms' }" @click="toggle(c)">
            <span>{{ c.icon }} {{ c.name }} <span class="text-xs text-gray-400">· {{ c.posts.length }}</span></span>
            <span class="text-lg">{{ inside(c) ? '✅' : '⬜' }}</span>
          </button>
        </div>
        <div class="shrink-0 flex gap-2 px-4 pb-4 pt-2 border-t border-gray-800">
          <input v-model="name" maxlength="30" class="flex-1 bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Новая коллекция" @keyup.enter="create" />
          <button class="px-4 rounded-xl bg-pink-600 text-sm" :disabled="!name.trim()" @click="create">Создать</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { loadCollections, saveCollections, withToggled, withCreated, hasPost } from '../services/collections';

export default {
  name: 'CollectionPickSheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { list: [], name: '' }; },
  async mounted() { this.list = await loadCollections(); },
  methods: {
    inside(c) { return hasPost(c, this.post); },
    async toggle(c) { this.list = withToggled(this.list, c.id, this.post); await saveCollections(this.list); },
    async create() {
      const before = this.list.length;
      const next = withCreated(this.list, this.name);
      if (next.length === before) return;
      const created = next[next.length - 1];
      this.list = withToggled(next, created.id, this.post);
      this.name = '';
      await saveCollections(this.list);
    },
  },
};
</script>
