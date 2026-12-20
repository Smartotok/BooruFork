<!--
  Recommendation settings: tags the user likes or dislikes, added by hand.
  They nudge the ranking of the feed (liked tags up, disliked tags down) on
  top of what the app learns from likes and skips. They never hide a post.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link to="/profile" class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Рекомендации</h1>
    </div>

    <div class="max-w-2xl mx-auto p-4 space-y-4">
      <router-link to="/profile/analytics" class="flex items-center justify-between p-4 bg-gray-800 hover:bg-gray-700 rounded-lg">
        <div>
          <div class="font-medium">Profile Analytics</div>
          <div class="text-xs text-gray-400">Что приложение узнало о ваших вкусах</div>
        </div>
        <span class="text-gray-500">›</span>
      </router-link>

      <router-link to="/profile/recommendations/for-you" class="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-pink-700 to-purple-700 hover:from-pink-600 hover:to-purple-600">
        <div>
          <div class="font-semibold">✨ Для вас</div>
          <div class="text-xs text-pink-100">Всё, что может понравиться. Здесь ваши теги и вкусы влияют сильнее, чем в ленте.</div>
        </div>
        <span class="text-pink-100">›</span>
      </router-link>

      <div class="bg-gray-800 rounded-lg p-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <div class="font-medium">Аналитика v2</div>
            <div class="text-xs text-gray-400 mt-1">{{ analyticsV2 ? 'На странице «Ваш вкус» есть расширенный разбор: рейтинги, источники, типы медиа, активность по дням, широта вкуса, идеи для поиска.' : 'Показывается только обычная аналитика.' }}</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="analyticsV2"
            class="relative shrink-0 w-12 h-7 rounded-full transition-colors"
            :class="analyticsV2 ? 'bg-pink-600' : 'bg-gray-600'"
            data-analytics-v2
            @click="setAnalyticsV2(!analyticsV2)"
          >
            <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform" :class="analyticsV2 ? 'translate-x-5' : ''"></span>
          </button>
        </div>
      </div>

      <div class="bg-gray-800 rounded-lg p-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <div class="font-medium">Рекомендации v2</div>
            <div class="text-xs text-gray-400 mt-1">{{ v2 ? 'Включена новая версия (v2).' : 'Включена прежняя версия (v1).' }}</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="v2"
            class="relative shrink-0 w-12 h-7 rounded-full transition-colors"
            :class="v2 ? 'bg-pink-600' : 'bg-gray-600'"
            @click="setV2(!v2)"
          >
            <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform" :class="v2 ? 'translate-x-5' : ''"></span>
          </button>
        </div>
        <ul class="text-xs text-gray-400 mt-3 space-y-1 list-disc pl-4">
          <li>запоминает художников и персонажей: долгий просмотр и лайки повышают их, быстрые пролистывания понижают;</li>
          <li>три быстрых пропуска подряд одного художника убирают его на несколько дней;</li>
          <li>чуть чаще показывает свежие и высоко оценённые арты.</li>
        </ul>
      </div>

      <div class="bg-gray-800 rounded-lg p-4 space-y-3">
        <h2 class="text-lg font-medium text-green-400">Мне нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться в ленте чаще. Можно вставить сразу список: 1girl, black_thighhighs.</p>
        <TagInput placeholder="Добавить тег…" :exclude="liked" @submit="add('liked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in liked" :key="tag" class="px-3 py-1 rounded-full bg-green-600/20 text-green-300 text-sm" @click="remove('liked', tag)">{{ tag }} ✕</button>
          <span v-if="!liked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>

      <div class="bg-gray-800 rounded-lg p-4 space-y-3">
        <h2 class="text-lg font-medium text-red-400">Мне не нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться реже. Список тоже можно вставить целиком. Чтобы скрыть их совсем, используйте чёрный список.</p>
        <TagInput placeholder="Добавить тег…" :exclude="disliked" @submit="add('disliked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in disliked" :key="tag" class="px-3 py-1 rounded-full bg-red-600/20 text-red-300 text-sm" @click="remove('disliked', tag)">{{ tag }} ✕</button>
          <span v-if="!disliked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>

      <TagOverridesCard />
    </div>
  </div>
</template>

<script>
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import TagInput from '../components/TagInput.vue';
import TagOverridesCard from '../components/TagOverridesCard.vue';

export default {
  name: 'RecommendationSettingsView',
  components: { TagInput, TagOverridesCard },
  data() {
    return { liked: [], disliked: [], boosted: [], v2: true, analyticsV2: true };
  },
  async mounted() {
    const preferences = await StorageService.getPreferences();
    this.liked = Array.isArray(preferences.likedTags) ? preferences.likedTags : [];
    this.disliked = Array.isArray(preferences.dislikedTags) ? preferences.dislikedTags : [];
    this.boosted = Array.isArray(preferences.boostedTags) ? preferences.boostedTags : [];
    this.v2 = preferences.rankingVersion !== 'v1';
    this.analyticsV2 = preferences.analyticsV2 !== false;
  },
  methods: {
    add(which, tag) {
      const other = which === 'liked' ? 'disliked' : 'liked';
      // A tag is liked or disliked, not both
      this[other] = this[other].filter(t => t !== tag);
      if (!this[which].includes(tag)) this[which] = [...this[which], tag];
      this.save();
    },
    remove(which, tag) {
      this[which] = this[which].filter(t => t !== tag);
      this.save();
    },
    async setAnalyticsV2(on) {
      this.analyticsV2 = on;
      await StorageService.storePreferences({ analyticsV2: on });
    },
    async setV2(on) {
      this.v2 = on;
      await StorageService.storePreferences({ rankingVersion: on ? 'v2' : 'v1' });
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
    save() {
      // A pasted list adds several tags in a row: save once afterwards
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.persist(), 0);
    },
    async persist() {
      await StorageService.storePreferences({ likedTags: this.liked, dislikedTags: this.disliked, boostedTags: this.boosted.filter(t => this.liked.includes(t)) });
      // The feed rebuilds its profile only on change; apply now
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
  },
};
</script>
