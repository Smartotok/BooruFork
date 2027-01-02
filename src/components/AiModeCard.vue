<!-- Full AI mode: the AI looks at your liked arts and the feed follows what it saw -->
<template>
  <div class="bg-gray-800 rounded-lg p-4 space-y-3" data-ai-mode>
    <h2 class="text-lg font-medium">🤖 ИИ-режим</h2>
    <p class="text-xs text-gray-400">ИИ смотрит на ваши последние лайкнутые и избранные арты как человек (что нарисовано, поза, одежда, обстановка, настроение, стиль рисунка) и сам составляет поисковые запросы: по содержанию, по стилю и по авторам с похожим стилем. Лента и «Для вас» показывают похожие арты. Нужны ключ в «Меню → ИИ-помощник → ⚙️» и модель, которая умеет смотреть картинки.</p>
    <label class="flex items-center justify-between gap-3 text-sm">
      <span>Включить ИИ-режим</span>
      <input type="checkbox" :checked="store.aiMode" @change="toggle" />
    </label>
    <label class="flex items-center justify-between gap-3 text-sm">
      <span>Сколько артов смотреть (лайки и избранное)</span>
      <select class="bg-gray-700 rounded px-2 py-1" :value="store.aiAnalyzeCount" @change="setCount">
        <option v-for="n in counts" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
    <label class="flex items-center justify-between gap-3 text-sm">
      <span>Доля ИИ в ленте</span>
      <select class="bg-gray-700 rounded px-2 py-1" :value="store.aiFeedLevel" @change="setLevel">
        <option :value="0">выкл</option><option :value="2">2/10</option><option :value="5">5/10</option><option :value="8">8/10</option><option :value="10">каждый</option>
      </select>
    </label>
    <label class="flex items-center justify-between gap-3 text-sm">
      <span>Показывать только арты ИИ</span>
      <input type="checkbox" :checked="store.onlyAiArts" @change="setOnlyAi" />
    </label>
    <button class="w-full py-2 rounded bg-pink-600 text-sm disabled:opacity-50" :disabled="busy" @click="run">{{ busy ? 'ИИ смотрит арты…' : '🔄 Посмотреть арты и обновить' }}</button>
    <p v-if="error" class="text-sm text-red-300">{{ error }}</p>
    <div v-if="summary" class="text-sm bg-gray-700 rounded p-3 fade-in">
      <div class="font-medium mb-1">Что увидел ИИ</div>
      <div class="whitespace-pre-wrap">{{ summary }}</div>
      <div v-if="style" class="mt-1 text-gray-300"><b>Стиль:</b> {{ style }}</div>
      <div class="flex flex-wrap gap-1.5 mt-2"><span v-for="q in queries" :key="q" class="px-2 py-0.5 rounded-full bg-gray-600 text-xs">{{ q }}</span></div>
      <div v-if="at" class="text-[11px] text-gray-400 mt-2">Обновлено: {{ new Date(at).toLocaleString('ru-RU') }}</div>
    </div>
    <div class="text-xs text-gray-400">Запросов ИИ сегодня: {{ usageToday }}</div>
    <label class="flex items-center justify-between gap-3 text-sm">
      <span>Пауза ИИ-ленты до конца сессии</span>
      <input type="checkbox" :checked="paused" @change="togglePause" />
    </label>
    <div v-if="journal.length" class="text-sm bg-gray-700 rounded p-3">
      <div class="font-medium mb-1">Что ИИ записал</div>
      <div v-for="(j, ji) in journal" :key="ji" class="py-0.5 text-xs text-gray-300">{{ j.kind }}: {{ j.text }}</div>
    </div>
    <div v-if="remembered.length" class="text-sm bg-gray-700 rounded p-3">
      <div class="font-medium mb-1">Запомненные арты: ИИ ищет похожие</div>
      <div v-for="x in remembered" :key="x.id" class="py-0.5 text-gray-300 text-xs">#{{ x.id }}{{ x.artist ? ' · ' + x.artist : '' }}{{ x.tags ? ' · ' + x.tags.split(' ').slice(0, 4).join(' ') : '' }}</div>
    </div>
    <div v-if="wishes.length || tasteText" class="text-sm bg-gray-700 rounded p-3">
      <div class="font-medium mb-1">Что ИИ учитывает в ленте</div>
      <div v-for="w in wishes" :key="w.text" class="flex items-center justify-between gap-2 py-0.5">
        <span>Пожелание: {{ w.text }} <span class="text-gray-400 text-xs">({{ w.tags }})</span></span>
        <button class="text-xs text-red-300" @click="dropWish(w.text)">убрать</button>
      </div>
      <div v-if="tasteText" class="text-gray-300 mt-1"><b>Вкус по лайкам и избранному:</b> {{ tasteText }}</div>
    </div>
    <p class="text-[11px] text-gray-500">Один анализ — один запрос с несколькими маленькими картинками. Автоматически повторяется не чаще раза в 12 часов, пока режим включён.</p>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import { useSettingsStore } from '../stores/settings';
import { syncAiTaste, ANALYZE_COUNTS } from '../services/aiTaste';
import { loadWishes, removeWish } from '../services/aiWishes';
import { readLikedTaste } from '../services/likedTaste';
import { loadLoved } from '../services/lovedArts';
import { readAiJournal } from '../services/aiJournal';
import { readUsage, usageTotals } from '../services/aiAssistant';
import { isAiPaused, setAiPaused } from '../services/aiPause';

export default {
  name: 'AiModeCard',
  data() { return { busy: false, error: '', summary: '', style: '', queries: [], at: 0, counts: ANALYZE_COUNTS, wishes: loadWishes(), usageToday: usageTotals(readUsage()).today.req || 0, journal: readAiJournal().slice(0, 12), paused: isAiPaused(), remembered: loadLoved().slice(-12).reverse(), tasteText: readLikedTaste().text || '', tasteTags: readLikedTaste().tags || [] }; },
  computed: { store() { return useSettingsStore(); } },
  async mounted() {
    const p = (await StorageService.getPreferences()) || {};
    this.summary = p.aiSummary || ''; this.style = p.aiStyle || ''; this.queries = p.aiQueries || []; this.at = p.aiTasteAt || 0;
  },
  methods: {
    async toggle(e) {
      this.store.$patch({ aiMode: e.target.checked, activeModeId: e.target.checked ? 'ai' : this.store.activeModeId });
      this.store.saveSettings();
      if (e.target.checked && !this.queries.length) await this.run();
    },
    dropWish(text) { removeWish(text); this.wishes = loadWishes(); this.journal = readAiJournal().slice(0, 12); },
    togglePause(e) { setAiPaused(e.target.checked); this.paused = e.target.checked; },
    setOnlyAi(e) { this.store.$patch({ onlyAiArts: e.target.checked }); this.store.saveSettings(); },
    setLevel(e) { this.store.$patch({ aiFeedLevel: Number(e.target.value) }); this.store.saveSettings(); },
    setCount(e) { this.store.$patch({ aiAnalyzeCount: Number(e.target.value) }); this.store.saveSettings(); },
    async run() {
      this.busy = true; this.error = '';
      const r = await syncAiTaste({ force: true, count: this.store.aiAnalyzeCount });
      this.busy = false;
      if (!r.ok) { this.error = r.error; return; }
      this.summary = r.summary; this.style = r.style || ''; this.queries = r.queries; this.at = Date.now();
      this.store.saveSettings();
    },
  },
};
</script>
