<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[70] bg-black/95 text-white overflow-y-auto p-3">
      <div class="flex items-center justify-between mb-2"><h2 class="font-bold">⚖️ Сравнение</h2><button class="px-3 py-1 rounded-lg bg-gray-700 text-sm" @click="$emit('close')">Закрыть</button></div>
      <div class="grid grid-cols-2 gap-2">
        <img :src="a.sample_url || a.preview_file_url" class="w-full rounded-lg object-contain bg-gray-900" />
        <img :src="b.sample_url || b.preview_file_url" class="w-full rounded-lg object-contain bg-gray-900" />
      </div>
      <div class="mt-3 text-sm space-y-2">
        <div><span class="text-green-300">Общие теги ({{ diff.both.length }}):</span> {{ diff.both.slice(0, 40).join(', ') || '—' }}</div>
        <div><span class="text-sky-300">Только слева:</span> {{ diff.onlyA.slice(0, 30).join(', ') || '—' }}</div>
        <div><span class="text-pink-300">Только справа:</span> {{ diff.onlyB.slice(0, 30).join(', ') || '—' }}</div>
      </div>
    </div>
  </Teleport>
</template>
<script>
import { compareTags } from '../services/compare.js';
export default {
  name: 'CompareSheet',
  props: { a: { type: Object, required: true }, b: { type: Object, required: true } },
  emits: ['close'],
  computed: { diff() { return compareTags(this.a, this.b); } },
};
</script>
