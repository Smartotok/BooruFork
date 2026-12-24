<!-- "Что ИИ думает о ваших вкусах": text written by the AI, refreshed every few days -->
<template>
  <section class="bg-gray-800 rounded-lg p-5">
    <div class="flex items-center justify-between gap-2 mb-2">
      <h2 class="text-xs font-semibold uppercase tracking-wider text-pink-400">🤖 Что ИИ думает о ваших вкусах</h2>
      <button class="px-3 py-1 rounded bg-gray-700 text-xs" :disabled="busy" @click="refresh">{{ busy ? 'Пишу…' : 'Обновить' }}</button>
    </div>
    <p v-if="note" class="text-gray-100 leading-relaxed whitespace-pre-line text-sm">{{ note.text }}</p>
    <p v-else class="text-gray-400 text-sm">Пока ничего нет. Нужен API-ключ ИИ (Меню → ИИ-помощник → ⚙️) и несколько лайков.</p>
    <p v-if="note" class="text-xs text-gray-500 mt-2">Написано {{ when }}</p>
    <p v-if="error" class="text-xs text-red-300 mt-2">{{ error }}</p>
    <label class="flex items-center justify-between gap-3 mt-3 text-sm">
      <span class="text-gray-300">Писать сам</span>
      <select v-model.number="days" class="bg-gray-900 rounded px-2 py-1" @change="onDays">
        <option :value="0">Выключено</option>
        <option :value="1">Раз в день</option>
        <option :value="3">Раз в 3 дня</option>
        <option :value="7">Раз в неделю</option>
      </select>
    </label>
  </section>
</template>

<script>
import { readNote, readDays, setDays, generateNote } from '../services/aiTasteNote.js';

export default {
  name: 'AiTasteNoteCard',
  data() { return { note: readNote(), days: readDays(), busy: false, error: '' }; },
  computed: { when() { return this.note ? new Date(this.note.at).toLocaleString('ru-RU') : ''; } },
  async mounted() { if (this.days > 0) { const r = await generateNote().catch(() => null); if (r && r.note) this.note = r.note; } },
  methods: {
    onDays() { setDays(this.days); },
    async refresh() {
      this.busy = true; this.error = '';
      const r = await generateNote({ force: true });
      if (r.note) this.note = r.note; else if (!r.ok) this.error = r.error;
      this.busy = false;
    },
  },
};
</script>
