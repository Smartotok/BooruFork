<template>
  <div class="p-4 text-white pb-24 h-full overflow-y-auto">
    <div class="max-w-xl mx-auto space-y-4">
      <div class="flex items-center gap-2">
        <button class="p-2 -ml-2 text-gray-300" @click="$router.back()">‹</button>
        <h1 class="text-xl font-bold">Ещё функции</h1>
      </div>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">🎛 Наборы настроек</div>
        <p class="text-xs text-gray-400">Сохраните текущие настройки под именем («дома», «на людях») и переключайтесь одним нажатием. Ключи не сохраняются.</p>
        <div v-for="name in presetNames" :key="name" class="flex items-center gap-2 text-sm">
          <span class="flex-1 truncate">{{ name }}</span>
          <button class="px-2 py-1 rounded-lg bg-pink-600" @click="usePreset(name)">Применить</button>
          <button class="text-red-400 px-1" @click="dropPreset(name)">✕</button>
        </div>
        <div class="flex gap-2">
          <input v-model="presetName" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Название набора" />
          <button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="makePreset">Сохранить</button>
        </div>
        <p v-if="presetNote" class="text-xs text-green-300">{{ presetNote }}</p>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">⬇ Группы тегов с общим лимитом</div>
        <p class="text-xs text-gray-400">Несколько тегов считаются вместе: например, три любимых персонажа — не больше 3 артов из 10 на всех.</p>
        <div v-for="(g, i) in groups" :key="i" class="flex items-center gap-2 text-sm">
          <span class="flex-1">{{ g.tags.join(', ') }} — {{ levelLabel(g.level) }}</span>
          <button class="text-red-400 px-1" @click="dropGroup(i)">✕</button>
        </div>
        <input v-model="groupTags" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Теги через пробел: hatsune_miku kagamine_rin" />
        <div class="flex gap-2">
          <select v-model.number="groupLevel" class="flex-1 bg-black/30 rounded-lg px-2 py-2 text-sm">
            <option v-for="l in levels" :key="l.level" :value="l.level">{{ l.label }}</option>
          </select>
          <button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="addGroup">Добавить</button>
        </div>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">📁 Умные сборки</div>
        <p class="text-xs text-gray-400">Сборка сама пополняется новыми артами по тегам (раз в 12 часов и по кнопке).</p>
        <div v-for="r in smart" :key="r.id" class="flex items-center gap-2 text-sm">
          <span class="flex-1 truncate">{{ nameOf(r.id) }}: {{ r.tags }}</span>
          <button class="px-2 py-1 rounded-lg bg-gray-700" @click="runSmart(r)">Обновить</button>
          <button class="text-red-400 px-1" @click="dropSmart(r)">✕</button>
        </div>
        <div v-if="collections.length" class="space-y-2">
          <select v-model="smartCol" class="w-full bg-black/30 rounded-lg px-2 py-2 text-sm">
            <option value="">Выберите сборку…</option>
            <option v-for="c in collections" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option>
          </select>
          <div class="flex gap-2">
            <input v-model="smartTags" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Теги: hatsune_miku solo" />
            <button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="addSmart">+</button>
          </div>
        </div>
        <p v-else class="text-xs text-gray-500">Сначала создайте обычную сборку в «Мои коллекции».</p>
        <p v-if="smartNote" class="text-xs text-green-300">{{ smartNote }}</p>
      </section>

      <section class="bf-card p-4 rounded-2xl text-sm text-gray-300">
        <div class="font-medium text-white">⚖️ Сравнение двух артов</div>
        Откройте меню первого арта → «Отметить для сравнения», затем меню второго → «Сравнить с отмеченным».
      </section>
    </div>
  </div>
</template>

<script>
import { loadPresets, savePreset, applyPreset, deletePreset } from '../services/settingsPresets';
import { loadGroups, saveGroups, CAP_LEVELS } from '../services/tagCaps';
import { loadSmart, saveSmart, refreshSmart } from '../services/smartCollections';
import { loadCollections } from '../services/collections';

export default {
  name: 'ExtrasView',
  data() {
    return { presetNames: Object.keys(loadPresets()), presetName: '', presetNote: '', groups: loadGroups(), groupTags: '', groupLevel: 1, levels: CAP_LEVELS, smart: loadSmart(), collections: [], smartCol: '', smartTags: '', smartNote: '' };
  },
  async mounted() { this.collections = await loadCollections(); },
  methods: {
    async makePreset() { if (await savePreset(this.presetName)) { this.presetNames = Object.keys(loadPresets()); this.presetNote = 'Сохранено'; this.presetName = ''; } },
    async usePreset(n) { try { await applyPreset(n); this.presetNote = 'Применено, перезапуск…'; setTimeout(() => window.location.reload(), 600); } catch (e) { this.presetNote = e.message; } },
    dropPreset(n) { deletePreset(n); this.presetNames = Object.keys(loadPresets()); },
    levelLabel(l) { const x = CAP_LEVELS.find(v => v.level === l); return x ? x.label : ''; },
    addGroup() {
      const tags = this.groupTags.toLowerCase().split(/[\s,]+/).filter(Boolean);
      if (!tags.length) return;
      this.groups = [...this.groups, { tags, level: this.groupLevel }]; saveGroups(this.groups); this.groupTags = '';
    },
    dropGroup(i) { this.groups = this.groups.filter((_, k) => k !== i); saveGroups(this.groups); },
    nameOf(id) { const c = this.collections.find(x => x.id === id); return c ? c.name : id; },
    addSmart() {
      const tags = this.smartTags.trim().toLowerCase().split(/[\s,]+/).filter(Boolean).join(' ');
      if (!this.smartCol || !tags) return;
      this.smart = [...this.smart.filter(r => r.id !== this.smartCol), { id: this.smartCol, tags }]; saveSmart(this.smart); this.smartTags = '';
    },
    dropSmart(r) { this.smart = this.smart.filter(x => x.id !== r.id); saveSmart(this.smart); },
    async runSmart(r) { this.smartNote = 'Ищу…'; try { const n = await refreshSmart(r); this.smartNote = n ? `Добавлено артов: ${n}` : 'Новых артов нет'; } catch { this.smartNote = 'Не удалось загрузить'; } },
  },
};
</script>
