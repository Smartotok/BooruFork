<template>
  <div>
    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4">
      <div
        v-for="(post, index) in shown"
        :key="post.id"
        class="tile-in relative aspect-square bg-gray-800 rounded-lg overflow-hidden cursor-pointer"
        :class="isSelected(post) ? 'ring-4 ring-pink-500' : ''" :style="{ animationDelay: Math.min(index % 12, 11) * 35 + 'ms' }"
        style="content-visibility:auto;contain-intrinsic-size:160px"
        @click="onTap(post, index)"
        @pointerdown="startPress(post)"
        @pointerup="endPress"
        @pointerleave="endPress"
        @pointercancel="endPress"
        @contextmenu.prevent
      >
        <BooruImage :src="post.preview_file_url || post.file_url" alt="" class="w-full h-full object-cover" :loading="index < 18 ? 'eager' : 'lazy'" :fetchpriority="index < 18 ? 'high' : 'auto'" decoding="async" />
        <div v-if="isSelected(post)" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-pink-600 text-white text-sm flex items-center justify-center">✓</div>
      </div>
    </div>
    <div v-if="selected.length || note" class="fixed bottom-16 left-2 right-2 z-40 p-3 rounded-xl bg-gray-900 border border-gray-700 shadow-lg flex flex-wrap gap-2 items-center text-sm">
      <span v-if="selected.length" class="text-gray-300">Выбрано: {{ selected.length }}</span>
      <button v-if="selected.length" class="px-3 py-1.5 rounded bg-red-700" @click="hideAuthors">🚫 Скрыть авторов</button>
      <button v-if="selected.length" class="px-3 py-1.5 rounded bg-gray-700" @click="later">⏳ Позже</button>
      <button v-if="selected.length" class="px-3 py-1.5 rounded bg-blue-700" :disabled="saving" @click="saveSelected">{{ saving ? '⬇ ' + progress : '⬇ Сохранить' }}</button>
      <button v-if="selected.length && selected.length < posts.length" class="px-3 py-1.5 rounded bg-gray-700" @click="selected = posts.map(keyOf)">Все</button>
      <button class="px-3 py-1.5 rounded bg-gray-800" @click="selected = []; note = ''">✕</button>
      <span v-if="note" class="w-full text-xs text-green-300">{{ note }}</span>
    </div>
  </div>
</template>

<script>
import { useSettingsStore } from '../stores/settings';
import { actionFor, EVENT_FOR_ACTION } from '../services/gestureActions.js';
import BooruImage from './BooruImage.vue';
import ReportService from '../services/ReportService';
import { addToWatchLater } from '../services/collections.js';
import { downloadMany, summaryText } from '../services/massDownload.js';

export default {
  name: 'PostGrid',
  components: {
    BooruImage,
  },
  props: {
    posts: {
      type: Array,
      required: true,
    },
  },
  data() { return { selected: [], hidden: new Set(), note: '', saving: false, progress: '' }; },
  computed: {
    shown() { return this.hidden.size ? this.posts.filter(p => !this.hidden.has(`${p.source}|${p.id}`)) : this.posts; },
  },
  methods: {
    keyOf(p) { return `${p.source}|${p.id}`; },
    isSelected(p) { return this.selected.includes(this.keyOf(p)); },
    startPress(post) {
      this._longPress = false;
      clearTimeout(this._pressTimer);
      this._pressTimer = setTimeout(() => { this._longPress = true; this.onLong(post); }, 500);
    },
    endPress() { clearTimeout(this._pressTimer); },
    onLong(post) {
      const map = useSettingsStore().gestureActions;
      const action = actionFor(map, 'gridLongPress');
      const name = EVENT_FOR_ACTION[action];
      if (action === 'select' || !name) { this.toggle(post); return; }
      window.dispatchEvent(new CustomEvent('boorufork-post-action', { detail: { name, post } }));
      this.note = 'Готово';
      setTimeout(() => { this.note = ''; }, 1200);
    },
    toggle(post) {
      const k = this.keyOf(post);
      this.selected = this.selected.includes(k) ? this.selected.filter(x => x !== k) : [...this.selected, k];
      this.note = '';
    },
    onTap(post, index) {
      if (this._longPress) { this._longPress = false; return; }
      if (this.selected.length) { this.toggle(post); return; }
      this.emitPostClick(post, this.posts.indexOf(post));
    },
    async saveSelected() {
      if (this.saving) return;
      this.saving = true; this.progress = '0';
      const r = await downloadMany(this.chosen(), { onProgress: p => { this.progress = `${p.done + p.failed}/${p.total}`; } });
      this.saving = false; this.selected = []; this.note = summaryText(r);
    },
    chosen() { return this.posts.filter(p => this.selected.includes(this.keyOf(p))); },
    async hideAuthors() {
      const names = new Set();
      for (const p of this.chosen()) String(p.tag_string_artist || '').split(' ').filter(Boolean).slice(0, 1).forEach(a => names.add(a));
      for (const n of names) await ReportService.reportArtist(n);
      const hide = new Set(this.hidden);
      for (const p of this.posts) if (String(p.tag_string_artist || '').split(' ').some(a => names.has(a))) hide.add(this.keyOf(p));
      this.hidden = hide;
      this.note = names.size ? `Скрыто авторов: ${names.size}` : 'У выбранных нет тега автора';
      this.selected = [];
    },
    async later() {
      const list = this.chosen();
      for (const p of list) await addToWatchLater(p);
      this.note = `В «Посмотреть позже»: ${list.length}`;
      this.selected = [];
    },
    emitPostClick(post, index) {
      this.$emit('post-clicked', { post, index });
    },
  },
};
</script>
