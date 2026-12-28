<template>
  <div v-if="tags.length > 0">
    <h3 class="text-sm font-medium text-gray-400">{{ title }}</h3>
    <div class="flex flex-wrap gap-1 mt-1">
      <span 
        v-for="tag in visibleTags" 
        :key="tag"
        class="px-2 py-0.5 rounded text-xs cursor-pointer hover:opacity-80 transition-opacity"
        :class="colorClass"
        :data-tag="tag"
        :title="`Actions for '${tag}'`"
        @click="$emit('tag-click', tag, $event)"
      >
        {{ tag }}<span v-if="isBlockedTag(tag)" class="text-red-400" title="Заблокирован"> 🚫</span><span v-if="isFavTag(tag)" class="text-amber-300"> ⭐</span><span v-if="ru[tag]" class="opacity-70"> · {{ ru[tag] }}</span>
      </span>
      <button 
        v-if="tags.length > limit && !expanded" 
        @click="expanded = true"
        class="px-2 py-0.5 rounded text-xs bg-gray-600 hover:bg-gray-500 transition-colors"
      >
        +{{ tags.length - limit }} more
      </button>
      <button 
        v-if="expanded" 
        @click="expanded = false"
        class="px-2 py-0.5 rounded text-xs bg-gray-600 hover:bg-gray-500 transition-colors"
      >
        Show less
      </button>
    </div>
  </div>
</template>

<script>
import { isFavTag, refreshFavMarks } from '../services/favMarks.js';
import { useSettingsStore } from '../stores/settings';
import { translateMany, translateEnabled } from '../services/tagTranslate.js';

export default {
  name: 'TagSection',
  // tag-click fires with the tag name so the host (the Post Details sidebar)
  // can open its round action menu.
  emits: ['tag-click'],
  props: {
    title: String,
    tagString: String,
    colorClass: String,
    limit: {
      type: Number,
      default: 30
    },
    // Show a Russian translation next to each tag
    translate: { type: Boolean, default: false }
  },
  data() {
    return {
      expanded: false,
      ru: {}
    }
  },
  watch: {
    visibleTags: { immediate: true, handler() { this.loadTranslations(); } },
    translate() { this.loadTranslations(); }
  },
  mounted() { refreshFavMarks(); },
  methods: {
    isFavTag,
    isBlockedTag(tag) { const set = new Set((useSettingsStore().activeBlacklist || []).map(t => String(t).toLowerCase())); return set.has(String(tag).toLowerCase()); },
    async loadTranslations() {
      if (!this.translate || !translateEnabled()) return;
      const wanted = this.visibleTags.filter(t => !this.ru[t]);
      if (!wanted.length) return;
      const tr = await translateMany(wanted, { from: 'en', to: 'ru' });
      const next = { ...this.ru };
      for (const [tag, text] of tr) { if (text && text.toLowerCase() !== tag.replace(/_/g, ' ')) next[tag] = text; }
      this.ru = next;
    }
  },
  computed: {
    tags() {
      if (!this.tagString) return [];
      // To deduplicate properly we must convert to a Set to remove any duplicate overlapping tags
      return [...new Set(this.tagString.split(' ').filter(t => t.trim().length > 0))];
    },
    visibleTags() {
      if (this.expanded) return this.tags;
      return this.tags.slice(0, this.limit);
    }
  },
  watch: {
    tagString() {
      // Collapse when post changes
      this.expanded = false;
    }
  }
}
</script>
