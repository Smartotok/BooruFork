<template>
  <div class="space-y-2">
    <div class="text-sm font-medium">🔗 Подключения ИИ по порядку (если первое не отвечает, берётся следующее)</div>
    <div class="text-xs text-gray-400">№1 — основное (поля выше). Ниже запасные: № 2, 3… Укажите адрес сайта, например https://bazaarlink.ai/api/v1, «/chat/completions» добавится само.</div>
    <div class="rounded-lg bg-gray-900 px-3 py-2 text-xs">№1 {{ short(cfg) }} <span v-if="state(cfg)" class="text-amber-300"> · {{ state(cfg) }}</span></div>
    <div v-for="(e, i) in list" :key="i" class="rounded-lg bg-gray-900 p-2 space-y-2">
      <div class="flex items-center gap-1 text-xs">
        <span class="font-medium">№{{ i + 2 }}</span>
        <span class="flex-1 truncate text-gray-400">{{ short(e) }}<span v-if="state(e)" class="text-amber-300"> · {{ state(e) }}</span></span>
        <button class="px-2 py-1 bg-gray-800 rounded" :disabled="i === 0" @click="move(i, -1)">↑</button>
        <button class="px-2 py-1 bg-gray-800 rounded" :disabled="i === list.length - 1" @click="move(i, 1)">↓</button>
        <button class="px-2 py-1 bg-gray-800 rounded" @click="makeMain(i)">★ Основным</button>
        <button class="px-2 py-1 bg-gray-800 rounded text-red-300" @click="remove(i)">✕</button>
      </div>
      <div class="flex flex-wrap gap-1">
        <button v-for="p in sites" :key="p[0]" class="px-2 py-0.5 rounded-full bg-gray-800 text-[11px]" @click="e.url = p[1]; save()">{{ p[0] }}</button>
      </div>
      <input v-model="e.url" list="ai-site-list" class="w-full bg-gray-800 rounded-lg px-2 py-1.5 text-sm" placeholder="Адрес сайта: https://…/v1" @change="save" />
      <div v-if="urlHint(e)" class="text-[11px] text-amber-300">Возможно, вы имели в виду: <button class="underline" @click="e.url = urlHint(e); save()">{{ urlHint(e) }}</button></div>
      <datalist id="ai-site-list"><option v-for="p in sites" :key="p[1]" :value="p[1]">{{ p[0] }}</option></datalist>
      <div class="flex gap-1">
        <input v-model="e.model" :list="'models' + i" class="min-w-0 flex-1 bg-gray-800 rounded-lg px-2 py-1.5 text-sm" placeholder="Модель" @change="save" />
        <button class="px-2 py-1.5 bg-gray-800 rounded-lg text-xs" :disabled="busy === i" @click="loadModels(e, i)">{{ busy === i ? '…' : 'Модели' }}</button>
      </div>
      <datalist :id="'models' + i"><option v-for="m in models[i] || []" :key="m" :value="m" /></datalist>
      <input v-model="e.key" type="text" autocomplete="off" class="w-full bg-gray-800 rounded-lg px-2 py-1.5 text-sm" placeholder="API-ключ" @change="save" />
      <div v-if="models[i] && models[i].length" class="max-h-32 overflow-y-auto text-xs bg-gray-800 rounded-lg p-1">
        <input v-model="filter" class="w-full bg-gray-900 rounded px-2 py-1 mb-1" placeholder="Поиск по моделям (free — бесплатные)" />
        <button v-for="m in shownModels(i)" :key="m" class="block w-full text-left px-2 py-0.5 hover:bg-gray-700" @click="e.model = m; save()">{{ m }}</button>
      </div>
      <div v-if="msg[i]" class="text-xs text-amber-300">{{ msg[i] }}</div>
      <label class="flex items-center gap-2 text-xs">Лимит обновляется раз в
        <select v-model.number="e.resetHours" class="bg-gray-800 rounded px-1 py-0.5" @change="save"><option :value="24">день</option><option :value="168">неделю</option><option :value="720">месяц</option></select>
        <label class="ml-auto flex items-center gap-1"><input type="checkbox" :checked="e.enabled !== false" @change="e.enabled = $event.target.checked; save()" /> включено</label>
        <button v-if="state(e)" class="px-2 py-0.5 bg-gray-800 rounded" @click="wakeUp(e)">Сбросить сон</button>
      </label>
    </div>
    <button class="w-full py-2 rounded-lg bg-gray-800 text-sm" @click="add">＋ Добавить подключение</button>
  </div>
</template>

<script>
/* eslint-disable vue/no-mutating-props -- cfg is the AI settings object the user edits on purpose */
import { httpFetch } from '../services/httpClient.js';
import { baseOf, sleepInfo, wake } from '../services/aiChain.js';
import { saveAiConfig } from '../services/aiAssistant.js';

export default {
  name: 'AiChainEditor',
  props: { cfg: { type: Object, required: true }, autosave: { type: Boolean, default: false } },
  data() {
    // cfg is the AI settings object the user edits on purpose
    // eslint-disable-next-line vue/no-mutating-props
    if (!Array.isArray(this.cfg.extras)) this.cfg.extras = [];
    // the old single "backup" becomes the first extra
    if (this.cfg.backup && this.cfg.backup.key) { this.cfg.extras.unshift({ provider: 'custom', ...this.cfg.backup, resetHours: 24 }); this.cfg.backup = null; }
    return { now: Date.now(), models: {}, msg: {}, busy: -1, filter: '', timer: null, sites: [['TokenHarbor', 'https://tokenharbor.ai/v1'], ['BazaarLink', 'https://bazaarlink.ai/api/v1'], ['OpenRouter', 'https://openrouter.ai/api/v1'], ['Groq (бесплатно)', 'https://api.groq.com/openai/v1'], ['Cerebras (бесплатно)', 'https://api.cerebras.ai/v1'], ['Gemini (бесплатно)', 'https://generativelanguage.googleapis.com/v1beta/openai']] };
  },
  computed: { list() { return this.cfg.extras; } },
  mounted() { this.timer = setInterval(() => { this.now = Date.now(); }, 30000); },
  beforeUnmount() { clearInterval(this.timer); },
  methods: {
    save() { if (this.autosave) saveAiConfig(this.cfg); this.$emit('change'); },
    short(e) { let host = ''; try { host = new URL(e.url || 'https://x').hostname; } catch { host = e.provider || ''; } return `${e.provider && e.provider !== 'custom' ? e.provider : host}${e.model ? ' · ' + e.model : ''}`; },
    state(e) {
      void this.now;
      const s = sleepInfo(e); if (!s) return '';
      const min = Math.max(1, Math.round((s.until - Date.now()) / 60000));
      const t = min >= 1440 ? `${Math.floor(min / 1440)} д ${Math.floor((min % 1440) / 60)} ч` : min >= 60 ? `${Math.floor(min / 60)} ч ${min % 60} мин` : `${min} мин`;
      return `${s.why}, снова через ${t}`;
    },
    wakeUp(e) { wake(e); this.now = Date.now(); },
    urlHint(e) {
      const v = String(e.url || '').trim().toLowerCase().replace(/\/+$/, '');
      if (!v || this.sites.some(p => p[1].toLowerCase() === v)) return '';
      const hit = this.sites.find(p => { try { return new URL(p[1]).hostname.split('.')[0] === (new URL(v.includes('://') ? v : 'https://' + v).hostname.split('.')[0]); } catch { return false; } });
      return hit ? hit[1] : '';
    },
    add() { this.cfg.extras.push({ provider: 'custom', url: '', model: '', key: '', resetHours: 24, enabled: true }); this.save(); },
    remove(i) { this.cfg.extras.splice(i, 1); this.save(); },
    move(i, d) { const j = i + d; if (j < 0 || j >= this.cfg.extras.length) return; const a = this.cfg.extras; [a[i], a[j]] = [a[j], a[i]]; this.save(); },
    makeMain(i) {
      const e = this.cfg.extras[i]; const keys = ['provider', 'url', 'model', 'key', 'resetHours'];
      const old = {}; keys.forEach(k => { old[k] = this.cfg[k]; });
      keys.forEach(k => { this.cfg[k] = e[k]; });
      this.cfg.extras[i] = { ...e, ...old, provider: old.provider || 'custom', enabled: true };
      this.save();
    },
    shownModels(i) { const f = this.filter.trim().toLowerCase(); return (this.models[i] || []).filter(m => !f || m.toLowerCase().includes(f)).slice(0, 80); },
    async loadModels(e, i) {
      this.busy = i; this.msg[i] = '';
      try {
        const res = await httpFetch(`${baseOf(e.url)}/models`, { method: 'GET', timeoutMs: 15000, headers: e.key ? { authorization: `Bearer ${e.key}` } : {} });
        const text = await res.text();
        let data; try { data = JSON.parse(text); } catch { throw new Error('Сайт не отдал список моделей (проверьте адрес).'); }
        const ids = (Array.isArray(data) ? data : data.data || data.models || []).map(m => (typeof m === 'string' ? m : m.id || m.name)).filter(Boolean);
        this.models[i] = ids.sort((a, b) => (/free/i.test(b) ? 1 : 0) - (/free/i.test(a) ? 1 : 0) || a.localeCompare(b));
        if (!ids.length) this.msg[i] = 'Список пуст.';
      } catch (err) { this.msg[i] = err && err.message ? err.message : 'Не удалось получить список.'; }
      this.busy = -1;
    },
  },
};
</script>
