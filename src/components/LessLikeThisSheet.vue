<!-- "Меньше такого": one tap picks what to cut back — the author, a character, or a tag -->
<template>
  <Teleport to="body">
    <div class="fixed left-2 right-2 z-[66] sheet-panel bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl text-white p-4" style="bottom: calc(env(safe-area-inset-bottom, 0px) + 72px)" @touchstart.stop @touchend.stop>
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium">Что убрать из ленты?</p>
        <button class="text-gray-400 px-1" @click="$emit('close')">✕</button>
      </div>
      <div class="flex flex-col gap-2 mt-3">
        <button v-if="artist" class="press text-left px-3 py-2 rounded-xl bg-red-900/60" @click="hideArtist">🚫 Скрыть художника «{{ pretty(artist) }}»</button>
        <button v-for="c in characters" :key="c" class="press text-left px-3 py-2 rounded-xl bg-gray-800" @click="cap(c)">👤 Реже персонаж «{{ pretty(c) }}» (оставить любимым)</button>
        <div v-if="tags.length" class="flex flex-wrap gap-2 pt-1">
          <button v-for="t in tags" :key="t" class="press px-3 py-1.5 rounded-full text-sm bg-gray-800 border border-gray-700" @click="lower(t, 'тег')">⬇ {{ pretty(t) }}</button>
        </div>
      </div>
      <p v-if="done" class="text-xs text-green-300 mt-3">{{ done }}</p>
    </div>
  </Teleport>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import ReportService from '../services/ReportService';
import { nextTagLists } from '../services/tagActions';
import { setChangeSource } from '../services/changeLog';
import { cycleCap, CAP_LEVELS } from '../services/tagCaps.js';
import { lessLikeThisOptions } from '../services/lessLikeThis.js';

export default {
  name: 'LessLikeThisSheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { done: '' }; },
  computed: {
    opts() { return lessLikeThisOptions(this.post); },
    artist() { return this.opts.artist; },
    characters() { return this.opts.characters; },
    tags() { return this.opts.tags; },
  },
  methods: {
    pretty: t => String(t).replace(/_/g, ' '),
    async hideArtist() {
      await ReportService.reportArtist(this.artist);
      this.finish(`Художник «${this.pretty(this.artist)}» скрыт. Вернуть: Настройки → Reported & Blocked.`);
    },
    async lower(tag, what) {
      const prefs = (await StorageService.getPreferences()) || {};
      setChangeSource('меньше такого');
      await StorageService.storePreferences(nextTagLists(prefs, 'dislike', tag));
      RecommendationSystem.updateUserProfile().catch(() => {});
      this.finish(`Ставлю реже: ${what} «${this.pretty(tag)}».`);
    },
    cap(tag) { const lv = cycleCap(tag); const info = CAP_LEVELS.find(l => l.level === lv); this.done = lv ? `«${this.pretty(tag)}»: ${info.label}. Нажмите ещё раз, чтобы строже.` : `«${this.pretty(tag)}»: без ограничений.`; },
    finish(text) { this.done = text; setTimeout(() => this.$emit('close'), 1100); },
  },
};
</script>
