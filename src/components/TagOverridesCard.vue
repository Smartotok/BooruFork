<!--
  Tag query overrides: tags added to or removed from every search the feed
  sends, and classifications whose posts are never shown. Changes are saved
  as they are made. Lives on the Recommendations page.
-->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-5">
    <div>
      <h2 class="text-lg font-medium">Tag Query Overrides</h2>
      <p class="text-xs text-gray-400 mt-1">
        Modify every search query right before it is sent to the booru source, and check every post that comes back.
        You can paste a whole list, separated by commas or spaces.
      </p>
    </div>

    <div class="space-y-2">
      <div>
        <div class="text-sm font-medium">Always Include</div>
        <p class="text-xs text-gray-500">Added to the query if not already present.</p>
      </div>
      <TagInput placeholder="e.g. meme animated..." :exclude="always" @submit="add('always', $event)" />
      <div class="flex flex-wrap gap-2">
        <button v-for="tag in always" :key="tag" class="px-3 py-1 rounded-full bg-green-600/20 text-green-300 text-sm" @click="remove('always', tag)">{{ tag }} ✕</button>
      </div>
    </div>

    <div class="space-y-2">
      <div>
        <div class="text-sm font-medium">Never Include</div>
        <p class="text-xs text-gray-500">Removed from the query before it is sent.</p>
      </div>
      <TagInput placeholder="e.g. meme comic..." :exclude="never" @submit="add('never', $event)" />
      <div class="flex flex-wrap gap-2">
        <button v-for="tag in never" :key="tag" class="px-3 py-1 rounded-full bg-red-600/20 text-red-300 text-sm" @click="remove('never', tag)">{{ tag }} ✕</button>
      </div>
    </div>

    <div class="space-y-2">
      <div>
        <div class="text-sm font-medium">Never Include Classifications</div>
        <p class="text-xs text-gray-500">Posts the source classifies this way are never shown.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="option in options"
          :key="option"
          type="button"
          :aria-pressed="classes.includes(option)"
          :class="classes.includes(option) ? 'bg-pink-600 border-pink-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-500'"
          class="px-3 py-1 rounded-full border text-xs capitalize transition"
          @click="toggleClass(option)"
        >{{ option }}</button>
      </div>
    </div>
  </div>
</template>

<script>
import { mapActions } from 'pinia';
import { useSettingsStore } from '../stores/settings';
import { NEVER_INCLUDE_OPTIONS } from '../services/overrideRules.js';
import TagInput from './TagInput.vue';

export default {
  name: 'TagOverridesCard',
  components: { TagInput },
  data() {
    return { always: [], never: [], classes: [], options: NEVER_INCLUDE_OPTIONS };
  },
  async mounted() {
    const settings = useSettingsStore();
    await settings.initialize();
    this.always = [...(settings.tagAlwaysInclude || [])];
    this.never = [...(settings.tagNeverInclude || [])];
    this.classes = [...(settings.overrideNeverInclude || [])];
  },
  methods: {
    ...mapActions(useSettingsStore, ['setTagOverrides']),
    add(which, tag) {
      if (!this[which].includes(tag)) this[which] = [...this[which], tag];
      this.save();
    },
    remove(which, tag) {
      this[which] = this[which].filter(t => t !== tag);
      this.save();
    },
    toggleClass(option) {
      this.classes = this.classes.includes(option) ? this.classes.filter(c => c !== option) : [...this.classes, option];
      this.save();
    },
    save() {
      this.setTagOverrides({ alwaysInclude: this.always, neverInclude: this.never, neverIncludeOptions: this.classes });
    },
  },
};
</script>
