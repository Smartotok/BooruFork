<!-- All pages of a multi-page Pixiv artwork: swipe sideways -->
<template>
  <div class="fixed inset-0 z-50 bg-black flex flex-col text-white">
    <div class="flex items-center justify-between p-3">
      <span class="text-sm">{{ pages.length ? `${index + 1} / ${pages.length}` : '' }}</span>
      <button class="px-3 py-1 rounded-lg bg-gray-700 text-sm" @click="$emit('close')">Закрыть</button>
    </div>
    <p v-if="loading" class="m-auto text-gray-400">Загружаю страницы…</p>
    <p v-else-if="error" class="m-auto text-red-300 px-6 text-center">{{ error }}</p>
    <div v-else ref="strip" class="flex-1 flex overflow-x-auto snap-x snap-mandatory" style="touch-action: pan-x" @scroll.passive="onScroll">
      <div v-for="(pg, i) in pages" :key="i" class="snap-center shrink-0 w-full h-full flex items-center justify-center">
        <BooruImage :src="pg.url" class="max-w-full max-h-full object-contain" :loading="Math.abs(i - index) < 2 ? 'eager' : 'lazy'" />
      </div>
    </div>
  </div>
</template>

<script>
import BooruImage from './BooruImage.vue';
import BooruService from '../services/BooruService';

export default {
  name: 'PagePager',
  components: { BooruImage },
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { pages: [], index: 0, loading: true, error: '' }; },
  async mounted() {
    try {
      this.pages = await BooruService.getPostPages(this.post);
      if (!this.pages.length) this.error = 'Страницы не нашлись (возможно, нужен вход в Pixiv).';
    } catch (e) { this.error = 'Не удалось загрузить страницы: ' + (e && e.message ? e.message : e); }
    this.loading = false;
  },
  methods: {
    onScroll(e) { const el = e.target; this.index = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); },
  },
};
</script>
