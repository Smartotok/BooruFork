<template>
  <div 
    class="absolute top-0 right-0 w-80 h-full bg-transparent backdrop-blur-sm border-l border-gray-700 overflow-y-auto z-50 transition-transform duration-300 ease-in-out"
    :style="{ transform: show ? 'translateX(0)' : 'translateX(100%)' }"
  >
  <div class="p-4" style="padding-top: calc(1rem + env(safe-area-inset-top, 0)); padding-bottom: calc(5rem + env(safe-area-inset-bottom, 0));">
      <h2 class="text-xl font-bold mb-4">Settings</h2>
      <DeepDiveControls :post="post" @started="$emit('deep-dive-started')" />
      <!-- Plugin controls (api.ui.addToSlot('feed.sidebar')) -->
      <PluginSlot name="feed.sidebar" class="mb-4 space-y-4" :slot-props="{ post }" />
      
      <!-- Scrolling -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-1">
        <h3 class="pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Прокрутка</h3>
        <div class="text-sm font-medium mt-2 mb-2">Стиль прокрутки</div>
        <div class="grid grid-cols-2 gap-2 mb-2" data-scroll-style>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="scrollStyle !== 'horizontal' ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="scrollStyle = 'vertical'"
          >Лента ↕</button>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="scrollStyle === 'horizontal' ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="scrollStyle = 'horizontal'"
          >Свайп ↔</button>
        </div>
        <p class="text-xs text-gray-400 mb-1">{{ scrollStyle === 'horizontal' ? 'Листайте пальцем влево и вправо: влево — следующий арт, вправо — предыдущий.' : 'Бесконечная лента: листайте вверх и вниз.' }}</p>
        <ToggleRow v-model="autoScroll" label="Auto-scroll" />
        <div v-if="autoScroll" class="pb-2 pl-3 border-l border-gray-700 ml-1">
          <label class="text-xs text-gray-400 block mb-1">Seconds between scrolls</label>
          <input
            v-model.number="autoScrollSeconds"
            type="number"
            min="1"
            max="60"
            class="w-full bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-pink-600"
          />
          <ToggleRow v-model="autoScrollWaitForVideo" label="Wait for video to finish" />
        </div>
        <ToggleRow v-model="disableScrollAnimation" label="Disable scroll animation" />
      </section>

      <!-- Video -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-1">
        <h3 class="pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Видео</h3>
        <ToggleRow v-model="autoplayVideos" label="Autoplay Videos" />
        <ToggleRow v-model="loopVideos" label="Loop Videos" />
        <ToggleRow :modelValue="defaultMuted" label="Start Videos Muted" @update:modelValue="defaultMuted = $event; $emit('save-player-preferences')" />
      </section>

      <!-- Viewing -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-2">
        <h3 class="pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Просмотр</h3>
        <div data-focus-mode-toggle>
          <ToggleRow v-model="focusMode" label="Focus mode" hint="Прячет кнопки, остаётся только арт" />
        </div>
        <ToggleRow v-model="fullscreen" label="Полный экран" hint="Скрывает системные панели и кнопки приложения" />
        <div class="text-sm font-medium mt-1 mb-2">Media Type</div>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="mediaType.images ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="mediaType.images = !mediaType.images"
          >Images</button>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="mediaType.videos ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="mediaType.videos = !mediaType.videos"
          >Videos</button>
        </div>
      </section>

      <h3 class="px-1 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Теги</h3>
      <!-- Tag management -->
      <div class="mb-3 rounded-xl bg-gray-900/70 p-3">
        <label class="text-sm font-medium block mb-1">Whitelist Tags</label>
        <p class="text-xs text-gray-400 mb-2">Показывать только арты с этими тегами.</p>
        <div class="relative flex mb-2">
          <input 
            v-model="newWhitelistTag" 
            @input="onTagInput('whitelist')"
            @focus="onTagFocus('whitelist')"
            @keydown.enter.prevent="onTagEnter('whitelist')"
            @keydown.down.prevent="moveSuggestion('whitelist', 1)"
            @keydown.up.prevent="moveSuggestion('whitelist', -1)"
            @keydown.esc="closeSuggestions('whitelist')"
            @blur="closeSuggestions('whitelist')"
            type="text" 
            placeholder="Add tag..." 
            autocomplete="off"
            data-tag-input="whitelist"
            class="flex-1 bg-gray-700 border border-gray-600 rounded-l px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-pink-600"
          />
          <button 
            @click="handleAddWhitelist" 
            class="bg-pink-600 px-3 py-1.5 rounded-r text-sm"
          >
            Add
          </button>
          <ul
            v-if="suggest.whitelist.open && suggest.whitelist.items.length > 0"
            class="absolute left-0 right-0 top-full mt-1 z-30 max-h-56 overflow-y-auto rounded border border-gray-700 bg-gray-900 shadow-lg"
            data-tag-suggestions="whitelist"
          >
            <li
              v-for="(option, index) in suggest.whitelist.items"
              :key="option"
              class="px-3 py-1.5 text-sm cursor-pointer flex items-center justify-between gap-2"
              :class="index === suggest.whitelist.active ? 'bg-pink-600 text-white' : 'text-gray-200 hover:bg-gray-800'"
              :data-tag-suggestion="option"
              @pointerdown.prevent="pickSuggestion('whitelist', option)"
              @mouseenter="suggest.whitelist.active = index"
            >
              <span class="truncate">{{ option }}</span>
              <span v-if="suggest.whitelist.remote.has(option)" class="text-[10px] opacity-60 shrink-0">live</span>
            </li>
          </ul>
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <div 
            v-for="(tag, index) in whitelistTags" 
            :key="index"
            class="bg-gray-700 px-2 py-1 rounded text-xs flex items-center max-w-full min-w-0"
          >
            <span class="truncate" :title="tag">{{ tag }}</span>
            <button @click="removeWhitelistTag(index)" class="ml-1.5 shrink-0 text-gray-400 hover:text-white" :aria-label="`Remove ${tag}`">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3 w-3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      </div>
      
      <div class="mb-3 rounded-xl bg-gray-900/70 p-3">
        <label class="text-sm font-medium block mb-1">Blacklist Tags</label>
        <p class="text-xs text-gray-400 mb-2">Скрывать арты с этими тегами.</p>
        <div class="relative flex mb-2">
          <input 
            v-model="newBlacklistTag" 
            @input="onTagInput('blacklist')"
            @focus="onTagFocus('blacklist')"
            @keydown.enter.prevent="onTagEnter('blacklist')"
            @keydown.down.prevent="moveSuggestion('blacklist', 1)"
            @keydown.up.prevent="moveSuggestion('blacklist', -1)"
            @keydown.esc="closeSuggestions('blacklist')"
            @blur="closeSuggestions('blacklist')"
            type="text" 
            placeholder="Add tag..." 
            autocomplete="off"
            data-tag-input="blacklist"
            class="flex-1 bg-gray-700 border border-gray-600 rounded-l px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-pink-600"
          />
          <button 
            @click="handleAddBlacklist" 
            class="bg-pink-600 px-3 py-1.5 rounded-r text-sm"
          >
            Add
          </button>
          <ul
            v-if="suggest.blacklist.open && suggest.blacklist.items.length > 0"
            class="absolute left-0 right-0 top-full mt-1 z-30 max-h-56 overflow-y-auto rounded border border-gray-700 bg-gray-900 shadow-lg"
            data-tag-suggestions="blacklist"
          >
            <li
              v-for="(option, index) in suggest.blacklist.items"
              :key="option"
              class="px-3 py-1.5 text-sm cursor-pointer flex items-center justify-between gap-2"
              :class="index === suggest.blacklist.active ? 'bg-pink-600 text-white' : 'text-gray-200 hover:bg-gray-800'"
              :data-tag-suggestion="option"
              @pointerdown.prevent="pickSuggestion('blacklist', option)"
              @mouseenter="suggest.blacklist.active = index"
            >
              <span class="truncate">{{ option }}</span>
              <span v-if="suggest.blacklist.remote.has(option)" class="text-[10px] opacity-60 shrink-0">live</span>
            </li>
          </ul>
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <div 
            v-for="(tag, index) in blacklistTags" 
            :key="index"
            class="bg-red-900/60 px-2 py-1 rounded text-xs flex items-center max-w-full min-w-0"
          >
            <span class="truncate" :title="tag">{{ tag }}</span>
            <button @click="removeBlacklistTag(index)" class="ml-1.5 shrink-0 text-gray-400 hover:text-white" :aria-label="`Remove ${tag}`">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3 w-3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      </div>
      
      <div class="mt-4">
        <button
          @click="$emit('apply-settings')"
          class="w-full bg-pink-600 hover:bg-pink-700 text-white py-3 rounded-xl font-medium"
        >
          Apply Settings
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapWritableState, mapActions } from 'pinia';
import { useSettingsStore } from '../stores/settings';
import { usePlayerStore } from '../stores/player';
import tagSuggestion, { scoreTag } from '../services/TagSuggestionService';
import DeepDiveControls from './DeepDiveControls.vue';
import PluginSlot from './plugins/PluginSlot.vue';
import ToggleRow from './ToggleRow.vue';

export default {
  name: 'SettingsSidebar',
  components: { DeepDiveControls, PluginSlot, ToggleRow },
  props: {
    show: Boolean,
    post: { type: Object, default: null },
  },
  data() {
    return {
      newWhitelistTag: '',
      newBlacklistTag: '',
      unsubscribeSuggestions: null,
      focusedTagField: null,
      // Per-field dropdown state. `items` is filled synchronously from the
      // local index on every keystroke; `remote` tags from the enabled
      // sources arrive a beat later and are merged in.
      suggest: {
        whitelist: { open: false, items: [], active: -1, remote: new Set(), remoteTimer: null, query: '' },
        blacklist: { open: false, items: [], active: -1, remote: new Set(), remoteTimer: null, query: '' },
      },
    };
  },
  computed: {
    ...mapWritableState(useSettingsStore, [
      'autoScroll', 'autoScrollSeconds', 'autoScrollWaitForVideo', 'disableScrollAnimation', 'autoplayVideos', 'loopVideos',
      'mediaType', 'whitelistTags', 'blacklistTags', 'focusMode', 'scrollStyle', 'fullscreen'
    ]),
    ...mapWritableState(usePlayerStore, ['defaultMuted']),
  },
  mounted() {
    // Warm the local index (tag cache + view history) before the first
    // keystroke so the very first dropdown is already fast.
    tagSuggestion.prime();
    this.unsubscribeSuggestions = tagSuggestion.subscribe(() => {
      for (const which of ['whitelist', 'blacklist']) {
        if (this.focusedTagField === which) this.refreshSuggestions(which, this.tagInputValue(which));
        else this.suggest[which].items = [];
      }
    });
  },
  beforeUnmount() {
    this.unsubscribeSuggestions?.();
    for (const state of Object.values(this.suggest)) clearTimeout(state.remoteTimer);
  },
  methods: {
    ...mapActions(useSettingsStore, [
      'addWhitelistTag', 'removeWhitelistTag',
      'addBlacklistTag', 'removeBlacklistTag'
    ]),
    handleAddWhitelist() {
      this.commitTag('whitelist', this.newWhitelistTag);
    },
    handleAddBlacklist() {
      this.commitTag('blacklist', this.newBlacklistTag);
    },
    /** Add a tag to the list the field belongs to and reset the field. */
    commitTag(which, value) {
      // A pasted list ("tag_a, tag_b tag_c") is added tag by tag
      const tags = String(value == null ? '' : value).split(/[\s,;]+/).filter(Boolean);
      for (const tag of tags) {
        if (which === 'whitelist') this.addWhitelistTag(tag);
        else this.addBlacklistTag(tag);
      }
      if (which === 'whitelist') this.newWhitelistTag = '';
      else this.newBlacklistTag = '';
      this.closeSuggestions(which);
    },
    tagInputValue(which) {
      return which === 'whitelist' ? this.newWhitelistTag : this.newBlacklistTag;
    },
    excludeTags(which) {
      return which === 'whitelist' ? this.whitelistTags : this.blacklistTags;
    },
    onTagFocus(which) {
      this.focusedTagField = which;
      tagSuggestion.prime();
      const raw = this.tagInputValue(which);
      if (raw && raw.trim()) this.refreshSuggestions(which, raw);
    },
    onTagInput(which) {
      this.focusedTagField = which;
      this.refreshSuggestions(which, this.tagInputValue(which));
    },
    /**
     * Rank the local index immediately, then merge remote tags from the
     * enabled sources once they land. An answer for an older query is dropped
     * so typing fast never shows stale suggestions.
     */
    async refreshSuggestions(which, raw) {
      const state = this.suggest[which];
      const query = String(raw == null ? '' : raw).trim().toLowerCase();
      state.query = query;
      clearTimeout(state.remoteTimer);

      if (!query) {
        state.items = [];
        state.active = -1;
        state.open = false;
        return;
      }

      const exclude = this.excludeTags(which);
      const all = tagSuggestion.suggest(query, { limit: 10, exclude });
      // Right away only close matches; loose fuzzy matches are a fallback
      const close = all.filter((tag) => scoreTag(tag, query) <= 2);
      state.items = close;
      state.remote = new Set();
      state.active = close.length > 0 ? 0 : -1;
      state.open = close.length > 0;

      state.remoteTimer = setTimeout(async () => {
        tagSuggestion.markRemoteQuery(query);
        const popular = await tagSuggestion.popularSuggest(query, 10);
        if (this.focusedTagField !== which || state.query !== query || !tagSuggestion.isRemoteQueryCurrent(query)) return;
        const excludeNow = this.excludeTags(which);
        const remote = popular.map((tag) => tag.name).filter((tag) => !excludeNow.includes(tag));
        // Popular tags from the sources first, then the local matches
        const items = [...new Set([...remote, ...(remote.length ? close : all)])].slice(0, 12);
        if (items.length === 0) return;
        state.items = items;
        state.remote = new Set(remote);
        state.open = true;
        state.active = 0;
      }, 150);
    },
    closeSuggestions(which) {
      if (this.focusedTagField === which) this.focusedTagField = null;
      const state = this.suggest[which];
      state.open = false;
      state.active = -1;
      clearTimeout(state.remoteTimer);
    },
    moveSuggestion(which, step) {
      const state = this.suggest[which];
      if (!state.open || state.items.length === 0) return;
      state.active = Math.max(0, Math.min(state.items.length - 1, state.active + step));
    },
    onTagEnter(which) {
      const state = this.suggest[which];
      if (state.open && state.active >= 0 && state.items[state.active]) {
        this.pickSuggestion(which, state.items[state.active]);
        return;
      }
      this.commitTag(which, this.tagInputValue(which));
    },
    /** A tap on a suggestion adds it straight to that list. */
    pickSuggestion(which, tag) {
      this.commitTag(which, tag);
    }
  }
}
</script>
