<!-- After a favorite: asks why the art was liked; the answer is kept in your words -->
<template>
  <Teleport to="body">
    <div class="fixed left-2 right-2 z-[66] sheet-panel bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl text-white p-4" style="bottom: calc(env(safe-area-inset-bottom, 0px) + 72px)">
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium">⭐ Почему понравился этот арт?</p>
        <button class="text-gray-400 px-1" @click="$emit('close')">✕</button>
      </div>
      <input v-model="text" maxlength="200" class="mt-3 w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Своими словами (необязательно)" @keydown.enter="save" />
      <div class="flex gap-2 mt-3">
        <button class="flex-1 py-2 rounded-lg bg-yellow-600 text-sm" @click="save">Сохранить</button>
        <button class="px-4 py-2 rounded-lg bg-gray-700 text-sm" @click="$emit('close')">Пропустить</button>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { addLike } from '../services/rpExtras';
import { logAi } from '../services/aiJournal';

export default {
  name: 'FavoriteWhySheet',
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { text: '' }; },
  methods: {
    save() {
      const t = this.text.trim();
      if (t) { addLike(this.post.tags ? String(this.post.tags).slice(0, 160) : '', 'понравилось: ' + t.slice(0, 200)); logAi('любимое', t); }
      this.$emit('close');
    },
  },
};
</script>
