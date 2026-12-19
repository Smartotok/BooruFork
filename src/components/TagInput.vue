<!--
  A tag text field with suggestions. Suggestions come from the active
  sources' own tag search, most-posted first (like Danbooru's search box);
  only close prefix matches from the local catalog show before they arrive.
  Emits 'submit' with the chosen tag. Pressing the button with a partial
  word picks the best suggestion rather than searching the partial word.
-->
<template>
  <div class="relative">
    <form class="flex gap-2" @submit.prevent="onSubmit">
      <input
        v-model="query"
        :placeholder="placeholder"
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
        class="flex-1 min-w-0 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white"
        @input="onInput"
        @paste="onPaste"
      />
      <button type="submit" class="px-4 py-2 rounded bg-pink-600 hover:bg-pink-700 text-white text-sm font-medium">{{ buttonLabel }}</button>
    </form>
    <ul v-if="items.length" class="absolute z-20 left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg overflow-hidden shadow-xl max-h-72 overflow-y-auto">
      <li v-for="item in items" :key="item.name">
        <button type="button" class="w-full flex items-center justify-between gap-3 text-left px-3 py-2 text-sm text-white hover:bg-gray-700" @click="submit(item.name)">
          <span class="truncate">{{ item.name }}</span>
          <span v-if="item.count !== null" class="text-xs text-gray-400 shrink-0">{{ format(item.count) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script>
import tagSuggestion from '../services/TagSuggestionService';
import { scoreTag } from '../services/tagMatching.js';

const clean = value => String(value || '').trim().toLowerCase().replace(/\s+/g, '_');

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
    format(count) {
      return count >= 1000 ? `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k` : String(count);
    },
    onPaste(event) {
      const text = (event.clipboardData && event.clipboardData.getData('text')) || '';
      // More than one tag pasted: add them all right away
      if (/[\s,;]/.test(text.trim())) {
        event.preventDefault();
        this.query = text;
        this.onSubmit();
      }
    },
    onInput() {
      clearTimeout(this.timer);
      const query = clean(this.query);
      if (!query) { this.items = []; return; }
      // Instant: only close matches from the local catalog
      this.items = tagSuggestion.suggest(query, { limit: 8, exclude: this.exclude })
        .filter(tag => scoreTag(tag, query) <= 1)
        .map(name => ({ name, count: null }));
      this.timer = setTimeout(() => this.fetchRemote(query), 150);
    },
    async fetchRemote(query) {
      const popular = await tagSuggestion.popularSuggest(query, 10);
      if (clean(this.query) !== query) return;
      const remote = popular.filter(tag => !this.exclude.includes(tag.name));
      if (remote.length) this.items = remote;
    },
    onSubmit() {
      // A pasted list ("1girl, black_thighhighs solo") is added tag by tag
      const parts = this.query.split(/[\s,;]+/).map(clean).filter(Boolean);
      if (parts.length > 1) {
        for (const tag of [...new Set(parts)]) if (!this.exclude.includes(tag)) this.$emit('submit', tag);
        this.query = '';
        this.items = [];
        return;
      }
      const typed = clean(this.query);
      if (!typed) return;
      const exact = this.items.find(item => item.name === typed);
      // A partial word searches for the tag it most likely means
      this.submit(exact || !this.items.length ? typed : this.items[0].name);
    },
    submit(value) {
      const tag = clean(value);
      if (!tag) return;
      this.$emit('submit', tag);
      this.query = '';
      this.items = [];
    },
  },
};
</script>
