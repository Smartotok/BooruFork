<template>
  <div 
    class="absolute top-0 right-0 w-80 h-full bg-transparent backdrop-blur-sm border-l border-gray-700 overflow-y-auto z-50 transition-transform duration-300 ease-in-out"
    :style="{ transform: show ? 'translateX(0)' : 'translateX(100%)' }"
  >
  <div class="p-4" style="padding-top: calc(1rem + env(safe-area-inset-top, 0)); padding-bottom: calc(5rem + env(safe-area-inset-bottom, 0));">
      <h2 class="text-xl font-bold mb-4">Settings</h2>
      <AiModeCard class="mb-3" />
      <DeepDiveControls :post="post" @started="$emit('deep-dive-started')" />
      <!-- Plugin controls (api.ui.addToSlot('feed.sidebar')) -->
      <PluginSlot name="feed.sidebar" class="mb-4 space-y-4" :slot-props="{ post }" />
      
      <!-- Scrolling -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-1" :class="{ 'sb-collapsed': collapsed.scroll }">
        <h3 class="pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500 cursor-pointer select-none flex items-center justify-between" @click="toggle('scroll')">Прокрутка<span class="text-gray-400">{{ collapsed.scroll ? '▸' : '▾' }}</span></h3>
        <div class="text-sm font-medium mt-2 mb-2">Стиль прокрутки</div>
        <div class="grid grid-cols-2 gap-2 mb-2" data-scroll-style>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="scrollStyle !== 'horizontal' ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="scrollStyle = 'vertical'"
          >Лента ↕</button>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="scrollStyle === 'horizontal' ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="scrollStyle = 'horizontal'"
          >Свайп ↔</button>
        </div>
        <p class="text-xs text-gray-400 mb-1">{{ scrollStyle === 'horizontal' ? 'Листайте пальцем влево и вправо: влево — следующий арт, вправо — предыдущий.' : 'Бесконечная лента: листайте вверх и вниз.' }}</p>
        <ToggleRow v-model="aiDislikeAsk" label="ИИ спрашивает, что не понравилось" hint="После дизлайка ИИ смотрит на арт и предлагает отметить, что именно (нужен ключ ИИ, тратит токены)" />
        <ToggleRow v-model="hideRatedPosts" label="Не показывать размеченное" hint="Арты с лайком, дизлайком или избранным не возвращаются в рекомендации, «Для вас» и подборку ИИ" />
        <label class="flex items-center justify-between gap-2 py-2 text-sm">
          <span>Минимальный счёт арта<span class="block text-[11px] text-gray-500">Арты с меньшим счётом скрываются (0 — показывать все)</span></span>
          <select v-model.number="minScore" class="bg-gray-800 rounded px-2 py-1">
            <option :value="0">Любой</option><option :value="5">5</option><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option>
          </select>
        </label>
        <ToggleRow v-model="dislikeAutoAdvance" label="После «Не то» листать дальше" hint="Дизлайк сразу открывает следующий арт" />
        <ToggleRow v-model="autoScroll" label="Auto-scroll" />
        <div v-if="autoScroll" class="pb-2 pl-3 border-l border-gray-700 ml-1">
          <label class="text-xs text-gray-400 block mb-1">Seconds between scrolls</label>
          <input
            v-model.number="autoScrollSeconds"
            type="number"
            min="1"
            max="60"
            class="w-full bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-pink-600"
          />
          <ToggleRow v-model="autoScrollWaitForVideo" label="Wait for video to finish" />
        </div>
        <ToggleRow v-model="disableScrollAnimation" label="Disable scroll animation" />
      </section>

      <!-- Video -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-1" :class="{ 'sb-collapsed': collapsed.video }">
        <h3 class="pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500 cursor-pointer select-none flex items-center justify-between" @click="toggle('video')">Видео<span class="text-gray-400">{{ collapsed.video ? '▸' : '▾' }}</span></h3>
        <ToggleRow v-model="autoplayVideos" label="Autoplay Videos" />
        <ToggleRow v-model="loopVideos" label="Loop Videos" />
        <ToggleRow :modelValue="defaultMuted" label="Start Videos Muted" @update:modelValue="defaultMuted = $event; $emit('save-player-preferences')" />
      </section>

      <FeedModesCard />

      <!-- Viewing -->
      <section class="mb-3 rounded-xl bg-gray-900/70 px-3 py-2" :class="{ 'sb-collapsed': collapsed.view }">
        <h3 class="pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500 cursor-pointer select-none flex items-center justify-between" @click="toggle('view')">Просмотр<span class="text-gray-400">{{ collapsed.view ? '▸' : '▾' }}</span></h3>
        <div data-focus-mode-toggle>
          <ToggleRow v-model="focusMode" label="Focus mode" hint="Прячет кнопки, остаётся только арт" />
        </div>
        <ToggleRow v-model="onlyFavoriteTags" label="Только любимые теги" hint="Лента берёт арты хотя бы с одним из «Любимых тегов» (💖 в меню тега)" />
        <ToggleRow v-model="onlyFavoriteAuthors" label="Только любимые авторы и похожие" hint="Лента берёт арты только у авторов из «Любимых авторов» и похожих на них" />
        <ToggleRow v-model="freezeRecommendations" label="Не менять рекомендации" hint="Лента показывает уже подобранное: лайки и просмотры её больше не меняют" />
        <ToggleRow v-model="fullscreen" label="Полный экран" hint="Скрывает системные панели и кнопки приложения" />
        <div class="text-sm font-medium mt-1 mb-2">Media Type</div>
        <div class="grid grid-cols-3 gap-2">
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="mediaType.images ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="mediaType.images = !mediaType.images"
          >Images</button>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="mediaType.videos ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            @click="mediaType.videos = !mediaType.videos"
          >Videos</button>
          <button
            type="button"
            class="py-2 rounded-lg text-sm border transition-colors"
            :class="gifsOn ? 'bg-pink-600 border-pink-600 text-white' : 'border-gray-600 text-gray-400'"
            data-media-gifs
            @click="mediaType.gifs = !gifsOn"
          >GIFs</button>
        </div>
      </section>

      <div :class="{ 'sb-collapsed': collapsed.tags }">
      <h3 class="px-1 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 cursor-pointer select-none flex items-center justify-between" @click="toggle('tags')">Теги<span class="text-gray-400">{{ collapsed.tags ? '▸' : '▾' }}</span></h3>
      <!-- Tag management -->
      <div class="mb-3 rounded-xl bg-gray-900/70 p-3">
        <label class="text-sm font-medium block mb-1">Whitelist Tags</label>
        <p class="text-xs text-gray-400 mb-1">Тег с ~ в начале (~cat) значит «или»: достаточно одного из таких тегов.</p>
        <p class="text-xs text-gray-400 mb-2">Показывать только арты с этими тегами.</p>
        <div class="mb-2">
          <TagInput placeholder="Add tag..." :exclude="whitelistTags" @submit="commitTag('whitelist', $event)" />
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <div 
            v-for="(tag, index) in whitelistTags" 
            :key="index"
            class="bg-gray-700 px-2 py-1 rounded text-xs flex items-center max-w-full min-w-0"
          >
            <span class="truncate" :title="tag">{{ tag }}</span>
            <button @click="removeWhitelistTag(index)" class="ml-1.5 shrink-0 text-gray-400 hover:text-white" :aria-label="`Remove ${tag}`">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3 w-3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      </div>
      
      <div class="mb-3 rounded-xl bg-gray-900/70 p-3">
        <label class="text-sm font-medium block mb-1">Blacklist Tags</label>
        <p class="text-xs text-gray-400 mb-2">Скрывать арты с этими тегами.</p>
        <ToggleRow v-model="blacklistPaused" label="Выключить чёрный список на время" hint="Список останется, но арты с этими тегами будут показываться (для новых загрузок ленты)" />
        <div class="mb-2">
          <TagInput placeholder="Add tag..." :exclude="blacklistTags" @submit="commitTag('blacklist', $event)" />
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <div 
            v-for="(tag, index) in blacklistTags" 
            :key="index"
            class="bg-red-900/60 px-2 py-1 rounded text-xs flex items-center max-w-full min-w-0"
          >
            <span class="truncate" :title="tag">{{ tag }}</span>
            <button @click="removeBlacklistTag(index)" class="ml-1.5 shrink-0 text-gray-400 hover:text-white" :aria-label="`Remove ${tag}`">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3 w-3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      </div>
      </div>
      
      <div class="mt-4">
        <button
          @click="$emit('apply-settings')"
          class="w-full bg-pink-600 hover:bg-pink-700 text-white py-3 rounded-xl font-medium"
        >
          Apply Settings
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import AiModeCard from './AiModeCard.vue';
import { mapState, mapWritableState, mapActions } from 'pinia';
import { useSettingsStore } from '../stores/settings';
import { usePlayerStore } from '../stores/player';
import TagInput from './TagInput.vue';
import { normalizeMedia } from '../services/mediaKinds';
import DeepDiveControls from './DeepDiveControls.vue';
import PluginSlot from './plugins/PluginSlot.vue';
import ToggleRow from './ToggleRow.vue';
import FeedModesCard from './FeedModesCard.vue';

export default {
  name: 'SettingsSidebar',
  components: { DeepDiveControls, PluginSlot, ToggleRow, TagInput, FeedModesCard, AiModeCard },
  props: {
    show: Boolean,
    post: { type: Object, default: null },
  },
  data() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('booru-sidebar-collapsed') || '{}') || {}; } catch { /* ignore */ }
    return { collapsed: { scroll: !!saved.scroll, video: !!saved.video, view: !!saved.view, tags: !!saved.tags } };
  },
  computed: {
    ...mapWritableState(useSettingsStore, [
      'autoScroll', 'autoScrollSeconds', 'autoScrollWaitForVideo', 'disableScrollAnimation', 'autoplayVideos', 'loopVideos',
      'mediaType', 'whitelistTags', 'blacklistTags', 'blacklistPaused', 'hideRatedPosts', 'minScore', 'focusMode', 'scrollStyle', 'fullscreen', 'dislikeAutoAdvance', 'aiDislikeAsk', 'freezeRecommendations', 'onlyFavoriteAuthors', 'onlyFavoriteTags'
    ]),
    ...mapWritableState(usePlayerStore, ['defaultMuted']),
    gifsOn() { return normalizeMedia(this.mediaType).gifs; },
  },
  methods: {
    toggle(key) {
      this.collapsed = { ...this.collapsed, [key]: !this.collapsed[key] };
      try { localStorage.setItem('booru-sidebar-collapsed', JSON.stringify(this.collapsed)); } catch { /* ignore */ }
    },
    ...mapActions(useSettingsStore, [
      'addWhitelistTag', 'removeWhitelistTag',
      'addBlacklistTag', 'removeBlacklistTag'
    ]),
    /** Add a tag (or a pasted list) to the list the field belongs to. */
    commitTag(which, value) {
      const tags = String(value == null ? '' : value).split(/[\s,;]+/).filter(Boolean);
      for (const tag of tags) {
        if (which === 'whitelist') this.addWhitelistTag(tag);
        else this.addBlacklistTag(tag);
      }
    },
  }
}
</script>

<style scoped>
.sb-collapsed > :not(h3) { display: none; }
</style>
