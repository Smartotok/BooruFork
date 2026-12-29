<template>
  <div class="fixed left-3 bottom-24 z-[60] w-[min(260px,80vw)] rounded-xl border border-yellow-400/60 bg-neutral-900/95 p-3 shadow-xl text-sm text-white">
    <div class="mb-2 font-medium">Что не понравилось?</div>
    <div class="flex flex-col gap-2">
      <button v-for="r in REASONS" :key="r.id" class="rounded-lg bg-neutral-800 px-3 py-2 text-left active:bg-neutral-700" @click="pick(r)">
        {{ r.label }}
      </button>
      <button class="px-3 py-1 text-xs text-neutral-400" @click="$emit('close')">Пропустить</button>
    </div>
  </div>
</template>

<script>
import { profileKey } from '../services/profileKey.js';
import { capAuthorForReason } from '../services/authorCaps.js';

const REASONS = [
  { id: 'other-style', label: 'Похоже на другое' },
  { id: 'not-my-style', label: 'Не мой стиль' },
  { id: 'bad-quality', label: 'Плохое качество' },
];

export default {
  name: 'DislikeReasonMenu',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { REASONS }; },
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
  },
};
</script>
