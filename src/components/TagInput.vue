<!--
  A tag text field with suggestions from the booru tag catalog (local first,
  then the source's own tag search). Emits 'submit' with the chosen tag.
-->
<template>
  <div class="relative">
    <form class="flex gap-2" @submit.prevent="submit(query)">
      <input
        v-model="query"
        :placeholder="placeholder"
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
        class="flex-1 min-w-0 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white"
        @input="onInput"
      />
      <button type="submit" class="px-4 py-2 rounded bg-pink-600 hover:bg-pink-700 text-white text-sm font-medium">{{ buttonLabel }}</button>
    </form>
    <ul v-if="items.length" class="absolute z-20 left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg overflow-hidden shadow-xl max-h-64 overflow-y-auto">
      <li v-for="tag in items" :key="tag">
        <button type="button" class="w-full text-left px-3 py-2 text-sm text-white hover:bg-gray-700" @click="submit(tag)">{{ tag }}</button>
      </li>
    </ul>
  </div>
</template>

<script>
import tagSuggestion from '../services/TagSuggestionService';

export default {
  name: 'TagInput',
  props: {
    placeholder: { type: String, default: 'Тег' },
    buttonLabel: { type: String, default: 'Добавить' },
    exclude: { type: Array, default: () => [] },
  },
  emits: ['submit'],
  data() {
    return { query: '', items: [], timer: null };
  },
  mounted() { tagSuggestion.prime(); },
  beforeUnmount() { clearTimeout(this.timer); },
  methods: {
    onInput() {
      clearTimeout(this.timer);
      const query = this.query.trim().toLowerCase().replace(/\s+/g, '_');
      if (!query) { this.items = []; return; }
      this.items = tagSuggestion.suggest(query, { limit: 8, exclude: this.exclude });
      this.timer = setTimeout(async () => {
        tagSuggestion.markRemoteQuery(query);
        const remote = await tagSuggestion.remoteSuggest(query, 10);
        if (this.query.trim().toLowerCase().replace(/\s+/g, '_') !== query) return;
        const known = new Set(this.items);
        const fresh = remote.filter(tag => tag && !known.has(tag) && !this.exclude.includes(tag));
        this.items = [...this.items, ...fresh].slice(0, 10);
      }, 200);
    },
    submit(value) {
      const tag = String(value || '').trim().toLowerCase().replace(/\s+/g, '_');
      if (!tag) return;
      this.$emit('submit', tag);
      this.query = '';
      this.items = [];
    },
  },
};
</script>
