<!--
  A tag text field with suggestions. Suggestions come from the active
  sources' own tag search, most-posted first (like Danbooru's search box);
  only close prefix matches from the local catalog show before they arrive.
  Emits 'submit' with the chosen tag. Pressing the button with a partial
  word picks the best suggestion rather than searching the partial word.
-->
<template>
  <div ref="root" class="relative">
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
    <ul v-if="items.length" class="absolute z-20 left-0 right-0 bg-gray-800 border border-gray-600 rounded-lg overflow-hidden shadow-xl overflow-y-auto" :class="up ? 'bottom-full mb-1 max-h-56' : 'mt-1 max-h-72'">
      <li v-for="item in items" :key="item.name">
        <button type="button" class="w-full flex items-center justify-between gap-3 text-left px-3 py-2 text-sm text-white hover:bg-gray-700" @click="submit(prefix() + item.name)">
          <span class="truncate">{{ item.name }}<span v-if="item.hint" class="text-gray-400"> · {{ item.hint }}</span></span>
          <span v-if="item.count !== null" class="text-xs text-gray-400 shrink-0">{{ format(item.count) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script>
import { translateMany, asTag, hasCyrillic, translateEnabled } from '../services/tagTranslate.js';
import tagSuggestion from '../services/TagSuggestionService';
import { scoreTag } from '../services/tagMatching.js';

const clean = value => String(value || '').trim().toLowerCase().replace(/\s+/g, '_');

export default {
  name: 'TagInput',
  props: {
    placeholder: { type: String, default: 'Тег' },
    buttonLabel: { type: String, default: 'Добавить' },
    exclude: { type: Array, default: () => [] },
    // '' | 'artist' | 'character' | 'copyright': suggest only that kind of tag
    category: { type: String, default: '' },
  },
  emits: ['submit'],
  data() {
    return { query: '', items: [], timer: null, up: false };
  },
  watch: {
    // Open the list upwards when the keyboard or the bottom bar would hide it
    items(list) {
      if (!list.length) return;
      const el = this.$refs.root;
      if (!el) return;
      const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
      const rect = el.getBoundingClientRect();
      this.up = vh - rect.bottom < 260 && rect.top > 200;
    },
  },
  mounted() { tagSuggestion.prime(); },
  beforeUnmount() { clearTimeout(this.timer); },
  methods: {
    format(count) {
      return count >= 1000 ? `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k` : String(count);
    },
    // "~tag" means "this or others": suggestions look for the word after the ~
    prefix() { return this.query.trim().startsWith('~') ? '~' : ''; },
    searchWord() { return clean(this.query).replace(/^~/, ''); },
    onPaste(event) {
      const text = (event.clipboardData && event.clipboardData.getData('text')) || '';
      // More than one tag pasted: add them all right away
      if (/[\s,;]/.test(text.trim())) {
        event.preventDefault();
        this.query = text;
        this.onSubmit();
      }
    },
    // Russian words are turned into the English tag they mean
    async toEnglish(text) {
      if (!translateEnabled() || !hasCyrillic(text)) return text;
      const tr = await translateMany([text], { from: 'ru', to: 'en' });
      return asTag(tr.get(text)) || text;
    },
    async onInput() {
      clearTimeout(this.timer);
      const query = this.searchWord();
      if (!query) { this.items = []; return; }
      if (translateEnabled() && hasCyrillic(query)) {
        this.timer = setTimeout(async () => {
          const english = await this.toEnglish(query);
          if (this.searchWord() !== query || english === query) return;
          this.items = [{ name: english, count: null, hint: query }];
          this.fetchRemote(english).catch(() => {});
        }, 450);
        return;
      }
      // Instant: only close matches from the local catalog (it knows no tag
      // kinds, so a category search waits for the site's answer)
      this.items = this.category ? [] : tagSuggestion.suggest(query, { limit: 8, exclude: this.exclude })
        .filter(tag => scoreTag(tag, query) <= 1)
        .map(name => ({ name, count: null }));
      this.timer = setTimeout(() => this.fetchRemote(query), 150);
    },
    async fetchRemote(query) {
      const popular = await tagSuggestion.popularSuggest(query, 10, this.category);
      if (this.searchWord() !== query) return;
      const remote = popular.filter(tag => !this.exclude.includes(tag.name));
      if (remote.length) this.items = remote;
    },
    async onSubmit() {
      // A pasted list ("1girl, black_thighhighs solo") is added tag by tag
      let parts = this.query.split(/[\s,;]+/).map(clean).filter(Boolean);
      if (parts.length > 1) {
        parts = await Promise.all(parts.map(p => this.toEnglish(p)));
        for (const tag of [...new Set(parts)]) if (!this.exclude.includes(tag)) this.$emit('submit', tag);
        this.query = '';
        this.items = [];
        return;
      }
      let typed = this.searchWord();
      if (!typed) return;
      if (hasCyrillic(typed)) {
        // "синие волосы" (a phrase) is one tag: translate the whole text
        typed = await this.toEnglish(clean(this.query.replace(/^~/, '')).replace(/_/g, ' ')) ;
        typed = asTag(typed) || typed;
        this.items = [];
      }
      const exact = this.items.find(item => item.name === typed);
      // A partial word searches for the tag it most likely means
      this.submit(this.prefix() + (exact || !this.items.length ? typed : this.items[0].name));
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
