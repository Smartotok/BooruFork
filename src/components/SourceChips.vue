<!--
  Which of the active booru sources a search goes to. Nothing picked means
  all of them. Sources are added or removed under Settings > Sources.
-->
<template>
  <div v-if="sources.length > 1" class="flex flex-wrap items-center gap-2">
    <span class="text-xs text-gray-400">Источники:</span>
    <button
      v-for="source in sources"
      :key="source.url"
      class="px-3 py-1 rounded-full text-xs border"
      :class="isOn(source.url) ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-300'"
      @click="toggle(source.url)"
    >{{ source.name || source.url }}</button>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';

export default {
  name: 'SourceChips',
  props: { modelValue: { type: Array, default: () => [] } },
  emits: ['update:modelValue'],
  data() { return { sources: [] }; },
  async mounted() {
    await BooruService.initialize();
    this.sources = BooruService.activeSources.filter(Boolean);
  },
  methods: {
    isOn(url) { return !this.modelValue.length || this.modelValue.includes(url); },
    toggle(url) {
      const all = this.sources.map(source => source.url);
      const current = this.modelValue.length ? this.modelValue : all;
      let next = current.includes(url) ? current.filter(u => u !== url) : [...current, url];
      if (!next.length) next = all;
      this.$emit('update:modelValue', next.length === all.length ? [] : next);
    },
  },
};
</script>
