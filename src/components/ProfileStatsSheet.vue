<!--
  Danbooru profile stats panel opened from the "..." menu: a card with the
  user's level, join date and counts (uploads, edits, favorites, ...), like
  the stats block on a Danbooru user page.
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Danbooru profile">
      <div class="absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="relative w-full max-w-sm bg-gray-900 rounded-2xl border border-gray-700 shadow-2xl p-5 max-h-[85vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-white">Профиль Danbooru</h3>
          <button class="text-gray-400 hover:text-white text-xl leading-none" aria-label="Закрыть" @click="$emit('close')">✕</button>
        </div>

        <!-- No API login saved: ask for a user name -->
        <form v-if="needsName" class="space-y-3" @submit.prevent="lookup">
          <p class="text-sm text-gray-400">Введите имя пользователя Danbooru, чтобы увидеть его статистику. Чтобы видеть свой профиль автоматически, добавьте логин и API-ключ в настройках источников.</p>
          <input v-model="nameInput" placeholder="Имя пользователя" class="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white" />
          <button type="submit" class="w-full py-2 rounded bg-pink-600 hover:bg-pink-700 text-white font-medium">Показать</button>
          <p v-if="error" class="text-sm text-red-400">{{ error }}</p>
        </form>

        <p v-else-if="loading" class="text-gray-400 text-center py-8">Загрузка…</p>

        <div v-else-if="error" class="text-center py-6">
          <p class="text-red-400 text-sm mb-3">{{ error }}</p>
          <button class="px-4 py-2 rounded bg-gray-700 text-white text-sm" @click="reset">Назад</button>
        </div>

        <div v-else-if="profile">
          <div class="mb-4">
            <div class="text-xl font-bold text-white break-all">{{ profile.user.name }}</div>
            <div class="text-sm text-pink-400">{{ profile.user.level_string || profile.user.level }}</div>
            <div v-if="joined" class="text-xs text-gray-500 mt-1">На сайте с {{ joined }}</div>
          </div>
          <div class="space-y-2">
            <component
              :is="row.tags ? 'button' : 'div'"
              v-for="row in rows"
              :key="row.label"
              class="w-full flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2 text-left"
              :class="row.tags ? 'hover:bg-gray-700' : ''"
              @click="row.tags && openPosts(row)"
            >
              <span class="text-sm text-gray-300">{{ row.label }}</span>
              <span class="text-sm font-semibold text-white">{{ row.value }}<span v-if="row.tags" class="ml-2 text-gray-500">›</span></span>
            </component>
          </div>
          <button v-if="!profile.signedIn" class="mt-4 text-xs text-gray-400 underline" @click="reset">Другой пользователь</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import BooruService from '../services/BooruService.js';

const NAME_KEY = 'booruramen.danbooruProfileName';

// [label, user field] — shown only when Danbooru returned the field
const FIELDS = [
  ['Загружено постов', 'post_upload_count'],
  ['Правок тегов', 'post_update_count'],
  ['Правок заметок', 'note_update_count'],
  ['Комментариев', 'comment_count'],
  ['Сообщений на форуме', 'forum_post_count'],
  ['Правок вики', 'wiki_page_version_count'],
  ['Правок художников', 'artist_version_count'],
  ['Правок пулов', 'pool_version_count'],
  ['Положительных отзывов', 'positive_feedback_count'],
  ['Отрицательных отзывов', 'negative_feedback_count'],
];

const read = () => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } };
const write = value => { try { localStorage.setItem(NAME_KEY, value); } catch { /* storage may be unavailable */ } };

export default {
  name: 'ProfileStatsSheet',
  emits: ['close'],
  data() {
    return { loading: true, needsName: false, nameInput: read(), error: '', profile: null };
  },
  computed: {
    joined() {
      const d = this.profile && this.profile.user.created_at ? new Date(this.profile.user.created_at) : null;
      return d && !isNaN(d) ? d.toLocaleDateString('ru-RU') : '';
    },
    rows() {
      const user = this.profile.user;
      const rows = FIELDS.filter(([, key]) => typeof user[key] === 'number').map(([label, key]) => ({
        label, value: user[key], tags: key === 'post_upload_count' ? `user:${user.name}` : '',
      }));
      if (this.profile.favorites !== null) rows.splice(1, 0, { label: 'Избранных постов', value: this.profile.favorites, tags: `fav:${user.name}` });
      return rows;
    },
  },
  mounted() { this.load(this.nameInput); },
  methods: {
    async load(name) {
      this.loading = true; this.error = ''; this.needsName = false;
      try {
        const profile = await BooruService.getDanbooruProfile(name);
        if (profile) {
          this.profile = profile;
          if (!profile.signedIn) write(profile.user.name);
        } else if (name) {
          this.error = 'Пользователь не найден';
        } else {
          this.needsName = true;
        }
      } catch (e) {
        this.error = 'Не удалось загрузить профиль: ' + (e && e.message ? e.message : e);
      }
      this.loading = false;
      if (!this.profile && !this.error && !this.needsName) this.needsName = true;
      if (this.error && !this.profile && !name) this.needsName = false;
    },
    lookup() {
      const name = this.nameInput.trim();
      if (name) this.load(name);
    },
    openPosts(row) {
      const user = this.profile.user;
      const title = row.tags.startsWith('fav:') ? 'Избранные' : 'Загрузки';
      this.$emit('close');
      this.$router.push({ name: 'Browse', query: { tags: row.tags, title, sub: `${user.name} · ${user.level_string || ''}`.trim(), dan: '1' } });
    },
    reset() { this.profile = null; this.error = ''; this.needsName = true; this.loading = false; },
  },
};
</script>
