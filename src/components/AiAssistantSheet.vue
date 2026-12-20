<!--
  "⋯" → ИИ-помощник and the two tag pickers ("Не нравится" / "Очень нравится").
  mode: 'chat' | 'dislike' | 'love'. The API key is the user's own and stays on
  this device (localStorage, not part of profile exports).
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[65] flex flex-col justify-end" role="dialog" aria-modal="true">
      <div class="absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="relative bg-gray-900 rounded-t-2xl border-t border-gray-700 shadow-2xl flex flex-col text-white" style="max-height: 85vh; max-height: 85dvh" @touchstart.stop @touchmove.stop @touchend.stop @wheel.stop>
        <div class="shrink-0 flex items-center justify-between px-4 pt-4 pb-2">
          <h2 class="text-lg font-semibold">{{ title }}</h2>
          <div class="flex gap-2">
            <button v-if="mode === 'chat' && !setup" class="px-2 py-1 text-sm text-gray-300" @click="setup = true">⚙️</button>
            <button class="px-2 py-1 text-gray-300" @click="$emit('close')">✕</button>
          </div>
        </div>
        <p v-if="notice" class="shrink-0 mx-4 mb-2 px-3 py-2 rounded-lg text-sm bg-green-900/60 text-green-200">{{ notice }}</p>

        <!-- Tag pickers -->
        <div v-if="mode !== 'chat'" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" style="touch-action: pan-y">
          <p class="text-sm text-gray-400 mb-2">{{ mode === 'dislike' ? 'Выберите, что именно не понравилось (можно не выбирать ничего — тогда просто оценка арта).' : 'Выберите, что именно очень нравится.' }}</p>
          <div class="flex flex-wrap gap-2">
            <button v-for="t in tags" :key="t" class="px-3 py-1.5 rounded-full text-sm border" :class="picked.includes(t) ? (mode === 'dislike' ? 'bg-red-700 border-red-500' : 'bg-orange-600 border-orange-400') : 'bg-gray-800 border-gray-700'" @click="toggle(t)">{{ t }}</button>
          </div>
          <button class="mt-4 w-full py-3 rounded-xl font-semibold" :class="mode === 'dislike' ? 'bg-red-700' : 'bg-orange-600'" :disabled="busy" @click="applyPicked">{{ mode === 'dislike' ? '👎 Не нравится' : '🔥 Очень нравится' }}{{ picked.length ? ` (${picked.length})` : '' }}</button>
        </div>

        <!-- Settings -->
        <div v-else-if="setup" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 space-y-3" style="touch-action: pan-y">
          <p class="text-sm text-gray-400">Нужен ваш собственный API-ключ. Он хранится только на этом устройстве и не попадает в экспорт профилей. Запросы идут напрямую к выбранному сервису; ему отправляются теги текущего арта и ваш текст (само изображение — нет).</p>
          <label class="block text-sm">Сервис
            <select v-model="cfg.provider" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" @change="onProvider">
              <option v-for="(p, id) in providers" :key="id" :value="id">{{ p.label }}</option>
            </select>
          </label>
          <label class="block text-sm">API-ключ
            <input v-model="cfg.key" type="password" autocomplete="off" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" placeholder="sk-..." />
          </label>
          <label class="block text-sm">Модель
            <input v-model="cfg.model" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" :placeholder="providers[cfg.provider].model" />
          </label>
          <label v-if="cfg.provider === 'custom'" class="block text-sm">Адрес (…/chat/completions)
            <input v-model="cfg.url" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" placeholder="https://…/v1/chat/completions" />
          </label>
          <button class="w-full py-3 rounded-xl bg-blue-600 font-semibold" @click="saveCfg">Сохранить</button>
        </div>

        <!-- Chat -->
        <template v-else>
          <div ref="log" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2 space-y-2" style="touch-action: pan-y">
            <p v-if="!messages.length" class="text-sm text-gray-400">Напишите, например: «мне понравился этот арт из-за позы и цвета волос», «не нравится тег X», «добавь автора в любимые». Или нажмите «Спросить про теги».</p>
            <div v-for="(m, i) in messages" :key="i" class="flex" :class="m.role === 'user' ? 'justify-end' : 'justify-start'">
              <div class="max-w-[88%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap" :class="m.role === 'user' ? 'bg-blue-700' : 'bg-gray-800'">{{ m.text }}</div>
            </div>
            <div v-for="q in asks" :key="q.tag" class="bg-gray-800 rounded-xl p-3">
              <p class="text-sm"><b>Вам нравится тег «{{ q.tag }}»?</b></p>
              <p v-if="q.explain" class="text-xs text-gray-400 mt-1">{{ q.explain }}</p>
              <div class="flex flex-wrap gap-2 mt-2">
                <button v-for="a in answers" :key="a.id" class="px-3 py-1 rounded-full text-sm bg-gray-700" @click="answer(q, a.id)">{{ a.label }}</button>
              </div>
            </div>
            <p v-if="busy" class="text-sm text-gray-400">Думаю…</p>
            <p v-if="error" class="text-sm text-red-300">{{ error }}</p>
          </div>
          <div class="shrink-0 px-4 pb-4 pt-2 border-t border-gray-800">
            <button class="mb-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="send('Задай мне вопросы про 2–3 тега этого арта, в которых ты не уверен, что они мне нравятся, и объясни, что это за теги.')">❓ Спросить про теги</button>
            <div class="flex gap-2">
              <input v-model="draft" class="flex-1 bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Скажите ИИ…" @keyup.enter="send(draft)" />
              <button class="px-4 rounded-xl bg-blue-600" :disabled="busy || !draft.trim()" @click="send(draft)">➤</button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { useSettingsStore } from '../stores/settings';
import { useInteractionsStore } from '../stores/interactions';
import { AI_PROVIDERS, ASK_ANSWERS, askAi, parseAiReply, applyAiActions } from '../services/aiAssistant';

const CFG_KEY = 'booru-ai-config';
const loadCfg = () => {
  try { return { provider: 'openai', key: '', model: '', url: '', ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') }; } catch { return { provider: 'openai', key: '', model: '', url: '' }; }
};

export default {
  name: 'AiAssistantSheet',
  props: { post: { type: Object, default: null }, mode: { type: String, default: 'chat' } },
  emits: ['close'],
  data() {
    const cfg = loadCfg();
    return { cfg, setup: this.mode === 'chat' && !cfg.key, messages: [], asks: [], draft: '', busy: false, error: '', notice: '', picked: [], providers: AI_PROVIDERS, answers: ASK_ANSWERS };
  },
  computed: {
    title() { return this.mode === 'dislike' ? '👎 Не нравится' : this.mode === 'love' ? '🔥 Очень нравится' : '🤖 ИИ-помощник'; },
    tags() {
      const p = this.post || {};
      const list = s => String(s || '').split(/\s+/).filter(Boolean);
      return [...list(p.tag_string_artist), ...list(p.tag_string_character), ...list(p.tag_string_copyright), ...list(p.tag_string_general || p.tag_string)].slice(0, 60);
    },
  },
  methods: {
    onProvider() { this.cfg.model = ''; this.cfg.url = ''; },
    saveCfg() {
      try { localStorage.setItem(CFG_KEY, JSON.stringify(this.cfg)); } catch { /* ignore */ }
      this.setup = !this.cfg.key;
      this.notice = this.cfg.key ? 'Сохранено.' : '';
    },
    toggle(t) { this.picked = this.picked.includes(t) ? this.picked.filter(x => x !== t) : [...this.picked, t]; },
    async commit(actions) {
      const settings = useSettingsStore();
      const prefs = (await StorageService.getPreferences()) || {};
      const res = applyAiActions(prefs, actions, settings.blacklistTags);
      await StorageService.storePreferences(res.prefs);
      res.blacklist.forEach(t => settings.addBlacklistTag(t));
      if (res.ratePost && this.post) {
        const store = useInteractionsStore();
        const type = res.ratePost > 0 ? 'like' : 'dislike';
        store.logInteraction({ postId: this.post.id, type, value: 1, metadata: { post: this.post } });
        this.post[type === 'like' ? 'liked' : 'disliked'] = true;
        if (type === 'dislike' && settings.dislikeAutoAdvance) setTimeout(() => window.dispatchEvent(new CustomEvent('booru-advance')), 220);
      }
      RecommendationSystem.updateUserProfile().catch(() => {});
      return res.summary;
    },
    async applyPicked() {
      this.busy = true;
      try {
        const type = this.mode === 'dislike' ? 'dislike' : 'more';
        const actions = this.picked.map(tag => ({ type, tag }));
        actions.push({ type: 'ratePost', tag: '', value: this.mode === 'dislike' ? -1 : 1 });
        await this.commit(actions);
        this.$emit('close');
      } finally { this.busy = false; }
    },
    async send(text) {
      const t = String(text || '').trim();
      if (!t || this.busy) return;
      this.draft = ''; this.error = ''; this.notice = '';
      this.messages.push({ role: 'user', text: t });
      this.busy = true;
      try {
        const raw = await askAi(this.cfg, this.messages, this.post);
        const r = parseAiReply(raw);
        let text2 = r.say || '…';
        if (r.actions.length) {
          const done = await this.commit(r.actions);
          text2 += `\n\n✅ ${done.join('; ')}`;
        }
        this.messages.push({ role: 'assistant', text: text2 });
        this.asks = r.ask;
      } catch (e) {
        this.error = e && e.message ? e.message : 'Не удалось связаться с ИИ';
        this.messages.pop();
      } finally {
        this.busy = false;
        this.$nextTick(() => { const el = this.$refs.log; if (el) el.scrollTop = el.scrollHeight; });
      }
    },
    async answer(q, id) {
      this.asks = this.asks.filter(x => x.tag !== q.tag);
      if (id === 'sometimes') { this.notice = `«${q.tag}» — иногда: без изменений.`; return; }
      await this.commit([{ type: id, tag: q.tag }]);
      this.notice = `Готово: «${q.tag}».`;
    },
  },
};
</script>
