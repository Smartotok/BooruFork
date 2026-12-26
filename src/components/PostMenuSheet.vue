<!--
  The feed's "More" menu: actions for the open post, in the style of
  Boorusama's menu: comments, Danbooru favorite, tag history, copy link,
  open in browser, tags, original image, slideshow, settings.
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="More">
      <div class="sheet-backdrop absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="sheet-panel relative bg-gray-900 rounded-t-2xl border-t border-gray-700 shadow-2xl flex flex-col" style="max-height: 80vh; max-height: 80dvh">
        <div class="shrink-0 pt-3 pb-2"><div class="w-10 h-1 bg-gray-600 rounded-full mx-auto"></div></div>
        <p v-if="notice" class="shrink-0 mx-4 mb-2 px-3 py-2 rounded-lg text-sm" :class="noticeError ? 'bg-red-900/60 text-red-200' : 'bg-green-900/60 text-green-200'">{{ notice }}</p>
        <!-- The list scrolls on its own; touches must not reach the feed's swipe handlers -->
        <div
          class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6"
          style="touch-action: pan-y; -webkit-overflow-scrolling: touch"
          data-more-scroll
          @touchstart.stop
          @touchmove.stop
          @touchend.stop
          @wheel.stop
        >
        <button
          v-for="item in visibleItems"
          :key="item.id"
          class="sheet-item w-full flex items-center gap-4 px-6 py-3 text-left text-white hover:bg-gray-800 disabled:opacity-50"
          :disabled="busy"
          :data-more-item="item.id"
          :style="{ animationDelay: Math.min(visibleItems.indexOf(item), 12) * 22 + 'ms' }"
          @click="run(item)"
        >
          <span class="w-6 text-center">{{ item.icon }}</span>
          <span class="text-base">{{ item.label }}</span>
        </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { markedForCompare } from '../services/compare.js';
import { setPendingSearch, similarTags } from '../services/searchSession.js';
import { addToWatchLater } from '../services/collections.js';
import { cachePost } from '../services/offlineCache.js';
import ReportService from '../services/ReportService';
import BooruService from '../services/BooruService';
import { copyToClipboard } from '../services/ShareService';
import { hostOf } from '../services/feedInfo';
import { useSettingsStore } from '../stores/settings';
import { downloadPost } from '../services/downloadPost';
import { modesOrDefault, nextMode } from '../services/feedModes';

const isTauri = () => typeof window !== 'undefined' && !!window.__TAURI_INTERNALS__;

export default {
  name: 'PostMenuSheet',
  props: {
    post: { type: Object, default: null },
    slideshow: { type: Boolean, default: false },
  },
  emits: ['close', 'comments', 'tags', 'original', 'history', 'slideshow', 'settings', 'profile', 'fullscreen', 'ai', 'collection', 'download', 'less', 'note', 'sameAuthor', 'why', 'compare'],
  data() {
    return { favorited: null, vote: 0, busy: false, notice: '', noticeError: false, adapter: null };
  },
  computed: {
    isDanbooru() {
      return !!this.post && hostOf(this.post.source || '').endsWith('donmai.us');
    },
    postUrl() {
      if (!this.post) return '';
      return this.post.post_url || (this.post.id ? `https://danbooru.donmai.us/posts/${this.post.id}` : '');
    },
    modeName() {
      const st = useSettingsStore();
      const list = modesOrDefault(st.feedModes);
      return (list.find(m => m.id === st.activeModeId) || list[0]).name;
    },
    authorTag() { return String((this.post && this.post.tag_string_artist) || '').split(' ').filter(Boolean)[0] || ''; },
    visibleItems() {
      const items = [
        { id: 'comments', icon: '💬', label: 'Комментарии' },
        { id: 'mode', icon: '🎛️', label: `Режим: ${this.modeName} (сменить)` },
        { id: 'similar', icon: '🔎', label: 'Найти похожие на этот' },
        { id: 'later', icon: '⏳', label: 'Посмотреть позже' },
        { id: 'collection', icon: '📁', label: 'В коллекцию…' },
        { id: 'ai', icon: '🤖', label: 'ИИ-помощник' },
        { id: 'aiDislike', icon: '👎', label: 'Не нравится…' },
        { id: 'aiLove', icon: '🔥', label: 'Очень нравится…' },
      ];
      if (this.isDanbooru) {
        items.push({ id: 'favorite', icon: this.favorited ? '💔' : '⭐', label: this.favorited ? 'Убрать из любимого' : 'Добавить в любимое' });
        items.push({ id: 'voteUp', icon: '👍', label: this.vote === 1 ? 'Оценка + (поставлена)' : 'Оценить +' });
        items.push({ id: 'voteDown', icon: '👎', label: this.vote === -1 ? 'Оценка − (поставлена)' : 'Оценить −' });
        items.push({ id: 'history', icon: '🕘', label: 'Открыть историю тегов' });
      }
      items.push(
        { id: 'download', icon: '📥', label: 'Сохранить на телефон' },
        { id: 'offline', icon: '📴', label: 'Сохранить для офлайна' },
        { id: 'copy', icon: '📋', label: 'Копировать ссылку' },
        { id: 'browser', icon: '🌐', label: 'Открыть в браузере' },
        { id: 'tags', icon: '🏷️', label: 'Просмотр тегов' },
        { id: 'original', icon: '🖼️', label: 'Просмотреть оригинальное изображение' },
        { id: 'fullscreen', icon: '⛶', label: 'Полный экран' },
        { id: 'slideshow', icon: this.slideshow ? '⏹️' : '▶️', label: this.slideshow ? 'Остановить слайд-шоу' : 'Слайд-шоу' },
      );
      if (this.isDanbooru) items.push({ id: 'profile', icon: '👤', label: 'Профиль Danbooru' });
      items.push({ id: 'compare', icon: '⚖️', label: markedForCompare() && markedForCompare().id !== (this.post && this.post.id) ? 'Сравнить с отмеченным' : 'Отметить для сравнения' });
      items.push({ id: 'why', icon: '🤔', label: 'Почему этот арт?' });
      items.push({ id: 'note', icon: '📝', label: 'Заметка к арту' });
      if (this.authorTag) items.push({ id: 'sameAuthor', icon: '🎨', label: 'Ещё арты этого автора' });
      items.push({ id: 'less', icon: '👎', label: 'Меньше такого…' });
      if (this.authorTag) items.push({ id: 'blockAuthor', icon: '🚫', label: `Скрыть автора «${this.authorTag.replace(/_/g, ' ')}»` });
      items.push({ id: 'settings', icon: '⚙️', label: 'Настройки' });
      return items;
    },
  },
  async mounted() {
    if (!this.isDanbooru) return;
    try {
      this.adapter = await BooruService.danbooru();
      if (this.adapter && this.post && this.post.id) this.favorited = await this.adapter.isFavorited(this.post.id);
    } catch { /* the toggle just stays "add" */ }
  },
  methods: {
    say(text, error = false) { this.notice = text; this.noticeError = error; },
    async run(item) {
      switch (item.id) {
        case 'comments': this.$emit('comments'); break;
        case 'mode': {
          const st = useSettingsStore();
          const m = st.applyFeedMode(nextMode(st.feedModes, st.activeModeId).id);
          if (m) this.say(`Режим «${m.name}» включён.`, false);
          break;
        }
        case 'download': {
          this.say('Сохраняю…');
          const r = await downloadPost(this.post);
          this.say(r.ok ? `Сохранено: ${r.where}` : r.error, !r.ok);
          break;
        }
        case 'offline': {
          this.say('Сохраняю для офлайна…');
          const ok = await cachePost(this.post, { force: true });
          this.say(ok ? 'Арт сохранён: его можно смотреть без интернета (включите «Кеш артов для офлайна»).' : 'Не удалось сохранить (видео и GIF не поддерживаются).', !ok);
          break;
        }
        case 'similar': {
          const tags = similarTags(this.post);
          if (!tags.length) { this.say('У арта нет подходящих тегов.', true); break; }
          setPendingSearch(tags);
          this.$emit('close');
          this.$router.push('/profile/search');
          break;
        }
        case 'blockAuthor': {
          await ReportService.reportArtist(this.authorTag);
          this.say(`Автор «${this.authorTag}» скрыт. Вернуть: Настройки → Reported & Blocked.`);
          break;
        }
        case 'later': {
          await addToWatchLater(this.post);
          this.say('Добавлено в «Посмотреть позже» (Профиль → Коллекции).');
          break;
        }
        case 'collection': this.$emit('collection'); break;
        case 'less': this.$emit('less'); break;
        case 'compare': this.$emit('compare'); break;
        case 'why': this.$emit('why'); break;
        case 'note': this.$emit('note'); break;
        case 'sameAuthor': this.$emit('sameAuthor'); break;
        case 'ai': this.$emit('ai', 'chat'); break;
        case 'aiDislike': this.$emit('ai', 'dislike'); break;
        case 'aiLove': this.$emit('ai', 'love'); break;
        case 'tags': this.$emit('tags'); break;
        case 'original': this.$emit('original'); break;
        case 'history': this.$emit('history'); break;
        case 'slideshow': this.$emit('slideshow'); break;
        case 'settings': this.$emit('settings'); break;
        case 'fullscreen': this.$emit('fullscreen'); break;
        case 'profile': this.$emit('profile'); break;
        case 'browser': await this.openExternal(this.postUrl); this.$emit('close'); break;
        case 'copy':
          this.say((await copyToClipboard(this.postUrl)) ? 'Ссылка скопирована.' : 'Не удалось скопировать ссылку.', false);
          break;
        case 'favorite': await this.toggleFavorite(); break;
        case 'voteUp': await this.castVote(1); break;
        case 'voteDown': await this.castVote(-1); break;
      }
    },
    async castVote(score) {
      if (!this.adapter) this.adapter = await BooruService.danbooru();
      if (!this.adapter || !this.adapter.isSignedIn) {
        this.say('Чтобы ставить оценки, войдите в Danbooru: Настройки профиля → Источники → значок ключа.', true);
        return;
      }
      this.busy = true;
      try {
        if (this.vote === score) {
          await this.adapter.unvotePost(this.post.id);
          this.vote = 0;
          this.say('Оценка убрана.');
        } else {
          await this.adapter.votePost(this.post.id, score);
          this.vote = score;
          this.say(score > 0 ? 'Поставлено +1.' : 'Поставлено −1.');
        }
      } catch (e) {
        this.say('Не получилось: ' + (e && e.message ? e.message : 'ошибка сети'), true);
      }
      this.busy = false;
    },
    async toggleFavorite() {
      if (!this.adapter) this.adapter = await BooruService.danbooru();
      if (!this.adapter || !this.adapter.isSignedIn) {
        this.say('Чтобы добавлять в любимое, войдите в Danbooru: Настройки профиля → Источники → значок ключа.', true);
        return;
      }
      this.busy = true;
      try {
        if (this.favorited) {
          await this.adapter.removeFavorite(this.post.id);
          this.favorited = false;
          this.say('Убрано из любимого на Danbooru.');
        } else {
          await this.adapter.addFavorite(this.post.id);
          this.favorited = true;
          let voted = false;
          if (useSettingsStore().upvoteOnFavorite) voted = await this.adapter.upvote(this.post.id);
          this.say(voted ? 'Добавлено в любимое на Danbooru и поставлен плюс арту.' : 'Добавлено в любимое на Danbooru.');
        }
      } catch (e) {
        this.say('Не получилось: ' + (e && e.message ? e.message : 'ошибка сети'), true);
      }
      this.busy = false;
    },
    async openExternal(url) {
      if (!url) return;
      if (isTauri()) {
        try {
          const { openUrl } = await import('@tauri-apps/plugin-opener');
          await openUrl(url);
          return;
        } catch { /* fall through to window.open */ }
      }
      window.open(url, '_blank', 'noopener');
    },
  },
};
</script>
