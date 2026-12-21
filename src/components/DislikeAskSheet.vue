<!-- After a dislike: the AI asks what exactly was not liked; tick tags or write a note -->
<template>
  <Teleport to="body">
    <div class="fixed left-2 right-2 z-[66] sheet-panel bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl text-white p-4" style="bottom: calc(env(safe-area-inset-bottom, 0px) + 72px)" @touchstart.stop @touchend.stop>
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium">🤖 {{ loading ? 'ИИ смотрит на арт…' : (question || 'Что именно не понравилось?') }}</p>
        <button class="text-gray-400 px-1" @click="$emit('close')">✕</button>
      </div>
      <p v-if="error" class="text-sm text-red-300 mt-2">{{ error }}</p>
      <div v-if="options.length" class="flex flex-wrap gap-2 mt-3">
        <button v-for="(o, i) in options" :key="o.tag" class="pop-in press px-3 py-1.5 rounded-full text-sm border" :style="{ animationDelay: i * 40 + 'ms' }" :class="picked.includes(o.tag) ? 'bg-red-700 border-red-500' : 'bg-gray-800 border-gray-700'" @click="toggle(o.tag)">{{ o.label }}</button>
      </div>
      <input v-if="options.length" v-model="note" maxlength="120" class="mt-3 w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Другое (своими словами)" />
      <div v-if="options.length" class="flex gap-2 mt-3">
        <button class="flex-1 py-2 rounded-lg bg-red-700 text-sm disabled:opacity-40" :disabled="!picked.length && !note.trim()" @click="apply">Запомнить</button>
        <button class="px-4 py-2 rounded-lg bg-gray-700 text-sm" @click="$emit('close')">Пропустить</button>
      </div>
    </div>
  </Teleport>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { askDislikeReason } from '../services/aiTaste';
import { nextTagLists } from '../services/tagActions';
import { addNotes } from '../services/aiAssistant';
import { setChangeSource } from '../services/changeLog';

export default {
  name: 'DislikeAskSheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { loading: true, error: '', question: '', options: [], picked: [], note: '' }; },
  async mounted() {
    const r = await askDislikeReason(this.post);
    this.loading = false;
    if (!r.ok) { if (r.error === 'no-key') return this.$emit('close'); this.error = r.error; return; }
    this.question = r.question; this.options = r.options;
  },
  methods: {
    toggle(t) { this.picked = this.picked.includes(t) ? this.picked.filter(x => x !== t) : [...this.picked, t]; },
    async apply() {
      let prefs = (await StorageService.getPreferences()) || {};
      let patch = null;
      for (const tag of this.picked) { patch = nextTagLists({ ...prefs, ...(patch || {}) }, 'dislike', tag); }
      if (patch) { setChangeSource('вопрос ИИ'); await StorageService.storePreferences(patch); RecommendationSystem.updateUserProfile().catch(() => {}); }
      if (this.note.trim()) addNotes([`Не нравится: ${this.note.trim()}`]);
      this.$emit('close');
    },
  },
};
</script>
