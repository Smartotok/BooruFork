<!-- "Find by description": the AI turns plain words into booru tag searches -->
<template>
  <div class="px-4 mt-2">
    <button v-if="!open" class="press w-full py-2 rounded-lg bg-gray-800 text-sm" @click="open = true">🧠 Найти по описанию словами</button>
    <div v-else class="pop-in rounded-lg bg-gray-800 p-3 space-y-2">
      <textarea v-model="text" rows="2" maxlength="300" class="w-full bg-gray-700 rounded px-3 py-2 text-sm" placeholder="Например: девушка в красном платье у моря ночью"></textarea>
      <button class="w-full py-2 rounded bg-pink-600 text-sm disabled:opacity-50" :disabled="busy || !text.trim()" @click="run">{{ busy ? 'Думаю…' : 'Подобрать теги' }}</button>
      <p v-if="error" class="text-sm text-red-300">{{ error }}</p>
      <div v-if="queries.length" class="fade-in">
        <p v-if="summary" class="text-xs text-gray-300 mb-2">{{ summary }}</p>
        <div class="flex flex-wrap gap-2">
          <button v-for="q in queries" :key="q" class="press px-3 py-1.5 rounded-full bg-gray-600 text-sm" @click="go(q)">🔍 {{ q.replace(/_/g, ' ') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { describeToQueries } from '../services/aiTaste';

export default {
  name: 'DescribeSearch',
  data() { return { open: false, text: '', busy: false, error: '', summary: '', queries: [] }; },
  methods: {
    async run() {
      this.busy = true; this.error = ''; this.queries = [];
      const r = await describeToQueries(this.text);
      this.busy = false;
      if (!r.ok) { this.error = r.error; return; }
      this.summary = r.summary; this.queries = r.queries;
    },
    go(q) { this.$router.push({ name: 'Browse', query: { tags: q, title: q.replace(/_/g, ' ') } }); },
  },
};
</script>
