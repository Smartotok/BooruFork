<!--
  Tag rules for the recommended feed: "only with this tag", "skip this tag",
  "if A then B is needed / not allowed". Saved as they are made.
-->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-3" data-tag-rules>
    <h2 class="text-lg font-medium">Правила по тегам</h2>
    <p class="text-xs text-gray-400">Условия для рекомендованной ленты. Арты, которые не подходят, пропускаются.</p>

    <div class="space-y-2">
      <select v-model="kind" class="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white">
        <option v-for="k in kinds" :key="k.id" :value="k.id">{{ k.label }}</option>
      </select>
      <TagInput :key="'a' + kind" :placeholder="needsB ? 'Первый тег (условие)…' : 'Тег…'" button-label="Выбрать" @submit="a = pick(a, $event, orA)" />
      <p v-if="a" class="text-xs text-pink-300">Тег: {{ a.split('~').join(' или ') }}
        <button type="button" class="ml-2 underline" @click="orA = !orA">{{ orA ? '✓ добавлю ещё через «или»' : '＋ «или» другой тег' }}</button></p>
      <template v-if="needsB">
        <TagInput :key="'b' + kind" placeholder="Второй тег…" button-label="Выбрать" @submit="b = pick(b, $event, orB)" />
        <p v-if="b" class="text-xs text-pink-300">Второй тег: {{ b.split('~').join(' или ') }}
          <button type="button" class="ml-2 underline" @click="orB = !orB">{{ orB ? '✓ добавлю ещё через «или»' : '＋ «или» другой тег' }}</button></p>
      </template>
      <button type="button" class="press w-full py-2 rounded bg-pink-600 disabled:opacity-40 text-white text-sm font-medium" :disabled="!canAdd" data-add-rule @click="addRule">Добавить правило</button>
    </div>

    <div class="flex flex-col gap-2">
      <button v-for="(rule, i) in rules" :key="i" class="pop-in press text-left px-3 py-2 rounded bg-gray-700 text-sm text-white flex justify-between gap-3" @click="removeRule(i)">
        <span>{{ describe(rule) }}</span><span class="text-gray-400">✕</span>
      </button>
      <span v-if="!rules.length" class="text-sm text-gray-500">Правил пока нет</span>
    </div>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import TagInput from './TagInput.vue';
import { RULE_KINDS, describeRule, isValidRule } from '../services/tagRules';

export default {
  name: 'TagRulesCard',
  components: { TagInput },
  data() { return { kinds: RULE_KINDS, kind: 'only', a: '', b: '', orA: false, orB: false, rules: [] }; },
  computed: {
    needsB() { return RULE_KINDS.find(k => k.id === this.kind).needsB; },
    canAdd() { return isValidRule({ kind: this.kind, a: this.a, b: this.b }); },
  },
  async mounted() {
    const preferences = (await StorageService.getPreferences()) || {};
    this.rules = Array.isArray(preferences.tagRules) ? preferences.tagRules : [];
  },
  methods: {
    describe: describeRule,
    pick(current, tag, or) { return or && current ? `${current}~${tag}` : tag; },
    addRule() {
      if (!this.canAdd) return;
      this.rules = [...this.rules, { kind: this.kind, a: this.a, ...(this.needsB ? { b: this.b } : {}) }];
      this.a = ''; this.b = ''; this.orA = false; this.orB = false;
      this.save();
    },
    removeRule(index) {
      this.rules = this.rules.filter((_, i) => i !== index);
      this.save();
    },
    async save() {
      await StorageService.storePreferences({ tagRules: this.rules });
      RecommendationSystem.loadTagRules().catch(() => {});
    },
  },
};
</script>
