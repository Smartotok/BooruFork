<!-- Feed modes switcher: chips for each mode, save/update/delete for the active one -->
<template>
  <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-2">
    <h3 class="pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Режимы ленты</h3>
    <div class="flex flex-wrap gap-2 mt-2">
      <button
        v-for="(m, i) in modes" :key="m.id"
        :style="{ animationDelay: Math.min(i, 8) * 40 + 'ms' }"
        class="mode-chip pop-in px-3 py-1.5 rounded-full text-sm border"
        :class="m.id === activeModeId ? 'bg-pink-600 border-pink-400 text-white' : 'bg-gray-800 border-gray-700 text-gray-200'"
        @click="pick(m)"
      >{{ m.icon }} {{ m.name }}</button>
    </div>
    <p v-if="note" class="fade-in text-xs text-green-300 mt-2">{{ note }}</p>
    <div v-if="adding" class="pop-in flex gap-2 mt-2">
      <input v-model="newName" maxlength="24" class="flex-1 bg-gray-800 rounded-lg px-3 py-1.5 text-sm" placeholder="Название режима" @keyup.enter="create" />
      <button class="px-3 rounded-lg bg-pink-600 text-sm" @click="create">ОК</button>
    </div>
    <div class="flex flex-wrap gap-2 mt-2 mb-1 text-xs">
      <button class="px-2 py-1 rounded bg-gray-800" @click="adding = !adding">＋ Новый из текущих настроек</button>
      <button class="px-2 py-1 rounded bg-gray-800" @click="update">💾 Обновить «{{ active.name }}»</button>
      <button v-if="modes.length > 1" class="px-2 py-1 rounded bg-gray-800 text-red-300" @click="remove">🗑 Удалить</button>
    </div>
    <div class="mt-2 border-t border-gray-800 pt-2">
      <div class="text-xs text-gray-400 mb-1">⏰ Режим по времени</div>
      <div v-for="(slot, i) in schedule" :key="i" class="flex items-center gap-1 mb-1 text-xs">
        <input v-model="slot.from" type="time" class="bg-gray-800 rounded px-1 py-1" @change="saveSchedule" />
        <span>–</span>
        <input v-model="slot.to" type="time" class="bg-gray-800 rounded px-1 py-1" @change="saveSchedule" />
        <select v-model="slot.modeId" class="bg-gray-800 rounded px-1 py-1 flex-1 min-w-0" @change="saveSchedule">
          <option v-for="m in modes" :key="m.id" :value="m.id">{{ m.icon }} {{ m.name }}</option>
        </select>
        <button class="px-2 py-1 rounded bg-gray-800 text-red-300" @click="removeSlot(i)">✕</button>
      </div>
      <button class="px-2 py-1 rounded bg-gray-800 text-xs" @click="addSlot">＋ Добавить промежуток</button>
    </div>
    <p class="text-[11px] text-gray-500 mb-1">Режим запоминает: «не менять рекомендации», «только любимые авторы», рейтинги, тип медиа и списки тегов.</p>
  </section>
</template>

<script>
import { useSettingsStore } from '../stores/settings';
import { modesOrDefault } from '../services/feedModes';

export default {
  name: 'FeedModesCard',
  data() { return { adding: false, newName: '', note: '', schedule: (useSettingsStore().modeSchedule || []).map(s => ({ ...s })) }; },
  computed: {
    store() { return useSettingsStore(); },
    modes() { return modesOrDefault(this.store.feedModes); },
    activeModeId() { return this.store.activeModeId; },
    active() { return this.modes.find(m => m.id === this.activeModeId) || this.modes[0]; },
  },
  methods: {
    saveSchedule() { this.store.modeSchedule = this.schedule.map(s => ({ ...s })); this.store.saveSettings(); },
    addSlot() { this.schedule.push({ from: '18:00', to: '23:59', modeId: this.modes[0].id }); this.saveSchedule(); },
    removeSlot(i) { this.schedule.splice(i, 1); this.saveSchedule(); },
    say(t) { this.note = t; setTimeout(() => { this.note = ''; }, 2500); },
    pick(m) { this.store.applyFeedMode(m.id); this.say(`Режим «${m.name}» включён.`); },
    create() {
      this.store.saveFeedMode({ name: this.newName });
      this.adding = false; this.newName = '';
      this.say('Новый режим сохранён и включён.');
    },
    update() { this.store.saveFeedMode({ id: this.active.id, name: this.active.name }); this.say(`«${this.active.name}» обновлён текущими настройками.`); },
    remove() { const n = this.active.name; this.store.deleteFeedMode(this.active.id); this.say(`«${n}» удалён.`); },
  },
};
</script>

<style scoped>
.mode-chip { transition: transform .15s ease, background-color .2s ease; }
.mode-chip:active { transform: scale(.92); }
</style>
