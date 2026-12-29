<!--
  Tag rules for the recommended feed: "only with this tag", "skip this tag",
  "if A then B is needed / not allowed". Saved as they are made.
-->
<template>
  <div class="bf-card p-4 space-y-3" data-tag-rules>
    <h2 class="text-lg font-medium">Правила по тегам</h2>
    <p class="text-xs text-gray-400">Условия для рекомендованной ленты. Арты, которые не подходят, пропускаются.</p>

    <div class="space-y-2">
      <select v-model="kind" class="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm text-white">
        <option v-for="k in kinds" :key="k.id" :value="k.id">{{ k.label }}</option>
      </select>
      <p class="text-xs text-gray-400">Тегов можно добавлять сколько угодно (или вставить списком). «Любой» — подойдёт хоть один, «Все сразу» — нужны все.</p>
      <TagInput :key="'a' + kind" :placeholder="kind === 'minOf' ? 'Теги списка…' : needsB ? 'Первый тег (условие)…' : 'Теги…'" button-label="Добавить" @submit="tagsA = addTag(tagsA, $event)" />
      <div v-if="tagsA.length" class="flex flex-wrap items-center gap-2">
        <button v-for="t in tagsA" :key="t" type="button" class="px-2.5 py-1 rounded-full bg-pink-600/25 text-pink-200 text-xs" @click="tagsA = tagsA.filter(x => x !== t)">{{ t }} ✕</button>
        <select v-if="kind !== 'minOf'" v-model="modeA" class="bg-gray-700 rounded px-2 py-1 text-xs"><option value="any">Любой из</option><option value="all">Все сразу</option></select>
      </div>
      <template v-if="needsB && kind === 'minOf'">
        <label class="flex items-center justify-between text-sm">Минимум совпадений<input v-model.number="minCount" type="number" min="1" max="20" class="w-20 bg-gray-700 rounded px-2 py-1 text-right" /></label>
      </template>
      <template v-else-if="needsB">
        <TagInput :key="'b' + kind" placeholder="Второй тег…" button-label="Добавить" @submit="tagsB = addTag(tagsB, $event)" />
        <div v-if="tagsB.length" class="flex flex-wrap items-center gap-2">
          <button v-for="t in tagsB" :key="t" type="button" class="px-2.5 py-1 rounded-full bg-purple-600/25 text-purple-200 text-xs" @click="tagsB = tagsB.filter(x => x !== t)">{{ t }} ✕</button>
          <select v-model="modeB" class="bg-gray-700 rounded px-2 py-1 text-xs"><option value="any">Любой из</option><option value="all">Все сразу</option></select>
        </div>
      </template>
      <button type="button" class="press w-full py-2 rounded bg-pink-600 disabled:opacity-40 text-white text-sm font-medium" :disabled="!canAdd" data-add-rule @click="addRule">Добавить правило</button>
    </div>

    <div class="flex flex-col gap-2">
      <input v-if="rules.length > 4" v-model="ruleFilter" class="w-full bg-gray-700 rounded px-3 py-2 text-sm" placeholder="🔍 Поиск по правилам" />
      <button v-for="row in ruleRows" :key="row.i" class="pop-in press text-left px-3 py-2 rounded bg-gray-700 text-sm text-white flex justify-between gap-3" @click="removeRule(row.i)">
        <span>{{ describe(row.rule) }}</span><span class="text-gray-400">✕</span>
      </button>
      <button v-if="filteredRules.length > 6" type="button" class="px-3 py-1 rounded-full bg-gray-800 text-gray-300 text-sm self-start" @click="showAllRules = !showAllRules">{{ showAllRules ? 'Свернуть' : 'Показать всех (' + filteredRules.length + ')' }}</button>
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
  data() { return { kinds: RULE_KINDS, kind: 'only', tagsA: [], tagsB: [], modeA: 'any', modeB: 'any', minCount: 2, rules: [], ruleFilter: '', showAllRules: false }; },
  computed: {
    // Rules matching the search, with their real index (for removing); the list is shown short until expanded
    filteredRules() {
      const q = this.ruleFilter.trim().toLowerCase();
      return this.rules.map((rule, i) => ({ rule, i })).filter(r => !q || this.describe(r.rule).toLowerCase().includes(q));
    },
    ruleRows() { return this.showAllRules ? this.filteredRules : this.filteredRules.slice(0, 6); },
    needsB() { return RULE_KINDS.find(k => k.id === this.kind).needsB; },
    a() { return this.tagsA.join(this.kind === 'minOf' ? '~' : this.modeA === 'all' ? '+' : '~'); },
    b() { return this.kind === 'minOf' ? String(this.minCount) : this.tagsB.join(this.modeB === 'all' ? '+' : '~'); },
    canAdd() { return isValidRule({ kind: this.kind, a: this.a, b: this.b }); },
  },
  async mounted() {
    const preferences = (await StorageService.getPreferences()) || {};
    this.rules = Array.isArray(preferences.tagRules) ? preferences.tagRules : [];
  },
  methods: {
    describe: describeRule,
    addTag(list, tag) { return list.includes(tag) ? list : [...list, tag]; },
    addRule() {
      if (!this.canAdd) return;
      this.rules = [...this.rules, { kind: this.kind, a: this.a, ...(this.needsB ? { b: this.b } : {}) }];
      this.tagsA = []; this.tagsB = []; this.modeA = 'any'; this.modeB = 'any';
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
