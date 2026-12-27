<template>
  <div class="min-h-screen bg-gray-900 text-white pb-24">
    <div class="p-4 space-y-3">
      <router-link to="/profile" class="text-sm text-gray-400">← Профиль</router-link>
      <h1 class="text-2xl font-bold">🧑 Аккаунт Danbooru</h1>
      <p class="text-xs text-gray-400">Всё, что связано с вашим аккаунтом, в одном месте. Вход нужен для голосов и избранного на сайте.</p>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">Вход</div>
        <p v-if="!accounts.length" class="text-xs text-gray-400">Источник Danbooru не найден. Добавьте его в Настройки → Источники.</p>
        <div v-for="a in accounts" :key="a.url" class="space-y-2">
          <div class="text-xs text-gray-400">{{ a.name || a.url }} · {{ a.userId && a.apiKey ? '✅ вход выполнен' : 'не выполнен' }}</div>
          <input v-model="a.userId" class="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Имя пользователя (User ID)" autocapitalize="off" />
          <input v-model="a.apiKey" type="password" class="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="API Key" autocomplete="off" />
        </div>
        <button v-if="accounts.length" class="w-full py-2 rounded-xl bg-pink-600 text-sm" @click="saveAccounts">Сохранить вход</button>
        <p v-if="note" class="text-xs text-green-300">{{ note }}</p>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-1">
        <div class="font-medium mb-1">Синхронизация</div>
        <label class="flex items-center justify-between gap-3 py-1 text-sm"><span>Избранное (⭐) копировать на Danbooru</span><input type="checkbox" :checked="store.syncDanbooruFavorites" @change="toggle('syncDanbooruFavorites', $event.target.checked)" /></label>
        <label class="flex items-center justify-between gap-3 py-1 text-sm"><span>Ставить +1 при добавлении в любимое</span><input type="checkbox" :checked="store.upvoteOnFavorite" @change="toggle('upvoteOnFavorite', $event.target.checked)" /></label>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-1">
        <div class="font-medium mb-1">Мои списки на Danbooru</div>
        <router-link v-for="l in links" :key="l[0]" :to="l[0]" class="flex items-center justify-between py-2 text-sm border-b border-gray-800 last:border-0"><span>{{ l[1] }}</span><span class="text-gray-500">›</span></router-link>
      </section>
    </div>
  </div>
</template>

<script>
import { useSettingsStore } from '../stores/settings';
import StorageService from '../services/StorageService';

export default {
  name: 'AccountView',
  data() {
    return {
      store: useSettingsStore(), accounts: [], note: '', all: [],
      links: [['/collection/favgroups', '⭐ Сборники избранного'], ['/collection/pools', '📚 Пулы'], ['/collection/saved', '🔍 Сохранённые поиски'], ['/collection/artists', '🎨 Художники'], ['/collection/forum', '💬 Форум']],
    };
  },
  async mounted() {
    try {
      const p = (await StorageService.getPreferences()) || {};
      this.all = Array.isArray(p.activeSources) ? p.activeSources : [];
      this.accounts = this.all.filter(s => s && s.type === 'danbooru');
    } catch { /* nothing saved yet */ }
  },
  methods: {
    toggle(key, on) { this.store[key] = on; try { this.store.saveSettings(); } catch { /* ignore */ } },
    async saveAccounts() {
      try { await StorageService.storePreferences({ activeSources: this.all }); this.note = 'Сохранено. Перезапустите приложение, чтобы вход применился везде.'; } catch { this.note = 'Не удалось сохранить.'; }
    },
  },
};
</script>
