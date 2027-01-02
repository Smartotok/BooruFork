<template>
  <div class="fixed left-3 bottom-24 z-[60] w-[min(260px,80vw)] rounded-xl border border-yellow-400/60 bg-neutral-900/95 p-3 shadow-xl text-sm text-white">
    <div class="mb-2 font-medium">Что не понравилось?</div>
    <div class="flex flex-col gap-2">
      <button v-for="r in REASONS" :key="r.id" class="rounded-lg bg-neutral-800 px-3 py-2 text-left active:bg-neutral-700" @click="pick(r)">
        {{ r.label }}
      </button>
      <div class="flex gap-2">
        <input v-model="text" maxlength="200" class="min-w-0 flex-1 rounded-lg bg-neutral-800 px-2 py-2 text-sm" placeholder="Своими словами…" @keydown.enter="saveText" />
        <button class="rounded-lg bg-yellow-600 px-3 text-sm disabled:opacity-40" :disabled="!text.trim()" @click="saveText">OK</button>
      </div>
      <button class="px-3 py-1 text-xs text-neutral-400" @click="$emit('close')">Пропустить</button>
    </div>
  </div>
</template>

<script>
import { profileKey } from '../services/profileKey.js';
import { capAuthorForReason } from '../services/authorCaps.js';
import { addLike } from '../services/rpExtras.js';
import { logAi } from '../services/aiJournal.js';

const REASONS = [
  { id: 'other-style', label: 'Похоже на другое' },
  { id: 'not-my-style', label: 'Не мой стиль' },
  { id: 'bad-quality', label: 'Плохое качество' },
];

export default {
  name: 'DislikeReasonMenu',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { REASONS, text: '' }; },
  methods: {
    pick(r) {
      // Reasons are logged per profile; the two style reasons also cap the author in the feed.
      try {
        const key = profileKey('booru-dislike-reasons');
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        list.push({ id: this.post && this.post.id, reason: r.id, at: Date.now() });
        localStorage.setItem(key, JSON.stringify(list.slice(-500)));
        capAuthorForReason(this.post && this.post.tag_string_artist, r.id);
      } catch { /* the reason is optional */ }
      this.$emit('close');
    },
    // A reason in the user's own words: kept in the reasons log and in the memory the RP reads
    saveText() {
      const t = this.text.trim();
      if (!t) return;
      try {
        const key = profileKey('booru-dislike-reasons');
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        list.push({ id: this.post && this.post.id, reason: 'custom', text: t.slice(0, 200), at: Date.now() });
        localStorage.setItem(key, JSON.stringify(list.slice(-500)));
        addLike(String((this.post && (this.post.tags || this.post.tag_string)) || '').slice(0, 160), 'не понравилось: ' + t.slice(0, 200));
        logAi('не понравилось', t);
      } catch { /* the reason is optional */ }
      this.$emit('close');
    },
  },
};
</script>
