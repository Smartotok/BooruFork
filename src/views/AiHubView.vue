<template>
  <div class="p-4 text-white pb-24 h-full overflow-y-auto">
    <div class="max-w-xl mx-auto space-y-4">
      <div class="flex items-center gap-2">
        <button class="p-2 -ml-2 text-gray-300" @click="$router.back()">‹</button>
        <h1 class="text-xl font-bold">🤖 ИИ</h1>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button v-for="c in cards" :key="c.id" class="bf-card p-3 text-left rounded-2xl active:scale-95 transition" @click="open(c)">
          <div class="text-2xl">{{ c.icon }}</div>
          <div class="font-medium text-sm mt-1">{{ c.title }}</div>
          <div class="text-[11px] text-gray-400">{{ c.sub }}</div>
        </button>
      </div>

      <AiTasteNoteCard />

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">📌 Постоянные правила ({{ rules.length }})</div>
        <input v-if="rules.length > 4" v-model="ruleSearch" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="🔍 Поиск по правилам" />
        <div v-if="!rules.length" class="text-xs text-gray-400">Пока пусто. Напишите ИИ «запомни: …» или добавьте тут.</div>
        <div v-for="(r, i) in rules" v-show="!ruleSearch || r.toLowerCase().includes(ruleSearch.toLowerCase())" :key="i" class="flex items-start gap-2 text-sm">
          <span class="flex-1">{{ r }}</span>
          <button class="text-red-400 px-1" @click="delRule(i)">✕</button>
        </div>
        <div class="flex gap-2">
          <input v-model="ruleDraft" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Новое правило" @keyup.enter="addRule" />
          <button class="px-3 rounded-lg bg-fuchsia-600" @click="addRule">+</button>
        </div>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">🧠 Заметки о вас ({{ notes.length }})</div>
        <div v-if="!notes.length" class="text-xs text-gray-400">ИИ ещё ничего не записал.</div>
        <div v-for="(n, i) in notes" :key="i" class="flex items-start gap-2 text-sm">
          <span class="flex-1">{{ n }}</span>
          <button class="text-red-400 px-1" @click="delNote(i)">✕</button>
        </div>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="flex items-center justify-between"><div class="font-medium">❤️ Любимые арты ({{ loved.length }})</div><button v-if="loved.length" class="px-3 py-1 rounded-lg bg-pink-600 text-sm" :disabled="lovedBusy" @click="lovedFeed">{{ lovedBusy ? 'Загружаю…' : '▶ Лента' }}</button></div>
        <p v-if="lovedNote" class="text-xs text-yellow-300">{{ lovedNote }}</p>
        <div v-if="!loved.length" class="text-xs text-gray-400">Пусто.</div>
        <div v-for="l in loved.slice(0, 20)" :key="l.key" class="flex items-start gap-2 text-sm">
          <span class="flex-1 truncate">{{ l.key }}<template v-if="l.note"> — {{ l.note }}</template></span>
          <button class="text-red-400 px-1" @click="delLoved(l.key)">✕</button>
        </div>
      </section>

      <router-link to="/profile/analytics" class="block text-center text-sm text-gray-400 underline">История изменений и отмена правок ИИ — в «Аналитике»</router-link>
    </div>

    <AiAssistantSheet v-if="sheet" :post="null" mode="chat" :preset="preset" @close="closeSheet" />
    <div v-if="tiles" class="fixed inset-0 z-50 bg-black overflow-y-auto">
      <button class="fixed top-3 right-3 z-50 bg-black/60 rounded-full w-9 h-9" @click="tiles = false">✕</button>
      <AiTiles />
    </div>
  </div>
</template>

<script>
import AiAssistantSheet from '../components/AiAssistantSheet.vue';
import AiTiles from '../components/AiTiles.vue';
import AiTasteNoteCard from '../components/AiTasteNoteCard.vue';
import { loadRules, saveRules, addRules, loadNotes, saveNotes } from '../services/aiAssistant';
import { loadLoved, removeLoved } from '../services/lovedArts';
import BooruService from '../services/BooruService';
import { setSearchSession } from '../services/searchSession';

export default {
  name: 'AiHub',
  components: { AiAssistantSheet, AiTiles, AiTasteNoteCard },
  data() {
    return {
      sheet: false, tiles: false, ruleSearch: '', lovedBusy: false, lovedNote: '', preset: '', ruleDraft: '',
      rules: loadRules(), notes: loadNotes(), loved: loadLoved(),
      cards: [
        { id: 'chat', icon: '💬', title: 'Чат с ИИ', sub: 'Спросить или дать команду' },
        { id: 'tiles', icon: '✨', title: 'ИИ подборка', sub: 'Арты по вашим вкусам' },
        { id: 'tags', icon: '🧹', title: 'Навести порядок в тегах', sub: 'ИИ предложит правки' },
        { id: 'week', icon: '📅', title: 'Отчёт за неделю', sub: 'Что изменилось во вкусе' },
        { id: 'taste', icon: '🎯', title: 'Что мне нравится?', sub: 'Разбор ваших вкусов' },
      ],
    };
  },
  methods: {
    open(c) {
      if (c.id === 'tiles') { this.tiles = true; return; }
      this.preset = c.id === 'tags'
        ? 'Посмотри мои списки тегов (блок, любимые, правила) и наведи порядок: убери дубли и противоречия, предложи что добавить.'
        : c.id === 'week' ? 'Сделай отчёт за неделю: что изменилось в моих вкусах, что я стал смотреть чаще или реже, и какие правила или теги стоит добавить.'
        : c.id === 'taste' ? 'Опиши подробно, что мне нравится и что нет, по моим вкусам и заметкам.' : '';
      this.sheet = true;
    },
    closeSheet() { this.sheet = false; this.preset = ''; this.rules = loadRules(); this.notes = loadNotes(); this.loved = loadLoved(); },
    addRule() { if (this.ruleDraft.trim()) { addRules([this.ruleDraft]); this.rules = loadRules(); this.ruleDraft = ''; } },
    delRule(i) { this.rules = this.rules.filter((_, k) => k !== i); saveRules(this.rules); },
    delNote(i) { this.notes = this.notes.filter((_, k) => k !== i); saveNotes(this.notes); },
    async lovedFeed() {
      this.lovedBusy = true; this.lovedNote = '';
      const posts = [];
      for (const l of this.loved) {
        try {
          const ads = BooruService.adapters || [];
          const ad = ads.find(a => a.name === l.source || a.source === l.source) || ads[0];
          const rows = ad ? await ad.getPosts({ tags: `id:${l.id}`, page: 1, limit: 1, skipSort: true }) : [];
          if (rows && rows[0]) posts.push(rows[0]);
        } catch { /* skip this one */ }
      }
      this.lovedBusy = false;
      if (!posts.length) { this.lovedNote = 'Не удалось загрузить арты (нужна сеть и тот же источник).'; return; }
      setSearchSession({ posts, loadMore: async () => posts });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: 0, postId: posts[0].id } });
    },
    delLoved(k) { removeLoved(k); this.loved = loadLoved(); },
  },
};
</script>
