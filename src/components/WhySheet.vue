<!-- "Почему этот арт?": which of your tags it matches, with one-tap More / Less -->
<template>
  <Teleport to="body">
    <div class="fixed left-2 right-2 z-[66] sheet-panel bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl text-white p-4" style="bottom: calc(env(safe-area-inset-bottom, 0px) + 72px)" @touchstart.stop @touchend.stop>
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium">Почему этот арт?</p>
        <button class="text-gray-400 px-1" @click="$emit('close')">✕</button>
      </div>
      <p class="text-sm text-gray-300 mt-2">{{ reason }}</p>
      <div v-if="liked.length" class="mt-2 text-xs text-green-300">Совпало с вашими вкусами: {{ liked.join(', ') }}</div>
      <div v-if="disliked.length" class="mt-1 text-xs text-red-300">Но есть нелюбимые: {{ disliked.join(', ') }}</div>
      <div class="flex flex-wrap gap-2 mt-3">
        <button v-for="t in tags" :key="t" class="press px-3 py-1.5 rounded-full text-sm bg-gray-800 border border-gray-700" @click="pick(t)">{{ t.replace(/_/g, ' ') }}</button>
      </div>
      <p class="text-xs text-gray-500 mt-2">Нажмите на тег, чтобы выбрать «больше» или «меньше».</p>
      <div v-if="chosen" class="flex gap-2 mt-2">
        <button class="flex-1 py-2 rounded-xl bg-green-700 text-sm" @click="apply('more')">🔥 Больше «{{ chosen.replace(/_/g, ' ') }}»</button>
        <button class="flex-1 py-2 rounded-xl bg-red-800 text-sm" @click="apply('dislike')">⬇ Меньше</button>
      </div>
      <p v-if="done" class="text-xs text-green-300 mt-2">{{ done }}</p>
    </div>
  </Teleport>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { nextTagLists } from '../services/tagActions';
import { setChangeSource } from '../services/changeLog';
import { whyChipText } from '../services/WhyChip.js';

export default {
  name: 'WhySheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { prefs: {}, chosen: '', done: '' }; },
  async mounted() { try { this.prefs = (await StorageService.getPreferences()) || {}; } catch { this.prefs = {}; } },
  computed: {
    tags() { return String(this.post.tag_string_general || this.post.tag_string || '').split(' ').filter(Boolean).slice(0, 14); },
    liked() { const s = new Set([...(this.prefs.likedTags || []), ...(this.prefs.favoriteTags || [])]); return this.tags.filter(t => s.has(t)).slice(0, 8); },
    disliked() { const s = new Set(this.prefs.dislikedTags || []); return this.tags.filter(t => s.has(t)).slice(0, 5); },
    reason() {
      const chip = whyChipText(this.post, {});
      if (chip) return chip;
      return this.liked.length ? 'Арт подобран по вашим любимым тегам.' : 'Общий подбор: в ленту примешиваются новые арты, чтобы вкус не застаивался.';
    },
  },
  methods: {
    pick(t) { this.chosen = t; },
    async apply(kind) {
      const prefs = (await StorageService.getPreferences()) || {};
      setChangeSource('почему этот арт');
      await StorageService.storePreferences(nextTagLists(prefs, kind, this.chosen));
      RecommendationSystem.updateUserProfile().catch(() => {});
      this.done = kind === 'more' ? `Буду показывать больше «${this.chosen}».` : `Буду показывать меньше «${this.chosen}».`;
      setTimeout(() => this.$emit('close'), 1100);
    },
  },
};
</script>
