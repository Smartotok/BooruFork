<template>
  <div
    :class="sideRight ? 'absolute top-0 right-0 border-l' : 'absolute top-0 left-0 border-r'"
    class="w-80 h-full bg-transparent backdrop-blur-sm border-gray-700 overflow-y-auto z-50 transition-transform duration-300 ease-in-out"
    :style="{ transform: show ? 'translateX(0)' : (sideRight ? 'translateX(100%)' : 'translateX(-100%)') }"
  >
    <div class="p-4" style="padding-top: calc(1rem + env(safe-area-inset-top, 0)); padding-bottom: calc(5rem + env(safe-area-inset-bottom, 0));">
      <h2 class="text-xl font-bold mb-4">Post Details</h2>

      <div class="space-y-4" v-if="post">
        <div v-if="myNote" class="rounded-xl bg-yellow-900/40 border border-yellow-700/50 p-3 text-sm">📝 {{ myNote }}</div>
        <!-- At a glance: author, character, rating, score, source -->
        <div class="rounded-xl bg-gray-900/70 p-3" data-details-summary>
          <div class="flex items-center gap-2">
            <span class="shrink-0 w-6 h-6 rounded text-xs font-bold flex items-center justify-center" :class="summaryRating.color">{{ summaryRating.letter }}</span>
            <span class="font-semibold truncate">{{ summaryArtist || 'Неизвестный автор' }}</span>
          </div>
          <div v-if="summaryCharacter" class="text-sm text-gray-300 mt-1">{{ summaryCharacter }}</div>
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-400 mt-2">
            <span>★ {{ post.score ?? 0 }}</span>
            <span v-if="post.fav_count != null">♥ {{ post.fav_count }}</span>
            <span>{{ summaryRating.label }}</span>
            <span class="text-pink-300">{{ booruName }}</span>
          </div>
        </div>

        <!-- Quick actions -->
        <div class="grid grid-cols-3 gap-2" data-details-actions>
          <button
            @click="openInBrowser"
            class="py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 transition-colors"
            title="Open in browser"
          >В браузере</button>
          <button
            @click="share"
            class="relative py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 transition-colors"
            :title="isMobile ? 'Share post' : 'Copy link'"
          >
            Поделиться
            <span
              v-if="linkCopied"
              class="absolute inset-0 bg-green-600 rounded-lg flex items-center justify-center text-white"
              style="animation: fadeOut 1.5s forwards;"
            >Copied!</span>
          </button>
          <button
            @click="$emit('report-block')"
            class="py-2 rounded-lg bg-red-900/40 hover:bg-red-900/70 text-xs text-red-300 transition-colors"
          >Жалоба</button>
        </div>

        <!-- Tag sections ordered and colored to match Danbooru -->
        <TagSection v-if="tagGroups.artist" title="Artist Tags" :tagString="tagGroups.artist" :translate="trRu" colorClass="bg-pink-900" @tag-click="openTagMenu" />
        <TagSection v-if="tagGroups.copyright" title="Copyright Tags" :tagString="tagGroups.copyright" :translate="trRu" colorClass="bg-[#c797ff] text-gray-900" @tag-click="openTagMenu" />
        <TagSection v-if="tagGroups.character" title="Character Tags" :tagString="tagGroups.character" :translate="trRu" colorClass="bg-green-900" @tag-click="openTagMenu" />
        <TagSection v-if="tagGroups.general" title="General Tags" :tagString="tagGroups.general" :translate="trRu" colorClass="bg-gray-700" @tag-click="openTagMenu" />
        <details v-if="tagGroups.meta" class="group"><summary class="cursor-pointer text-sm text-gray-400 py-1">Мета-теги</summary><TagSection title="Meta Tags" :tagString="tagGroups.meta" :translate="trRu" colorClass="bg-[#ead084] text-gray-900" @tag-click="openTagMenu" /></details>

        <!-- Fallback if specific tags don't exist but master string does -->
        <TagSection
          v-if="!tagGroups.artist && !tagGroups.character && !tagGroups.general && post.tag_string"
          title="All Tags"
          :tagString="post.tag_string"
          :translate="trRu" colorClass="bg-gray-700"
          @tag-click="openTagMenu"
        />

        <details>
          <summary class="cursor-pointer text-sm font-medium text-gray-400 py-1">Информация</summary>
          <ul class="space-y-1 text-sm mt-1">
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">ID</span>
              <span class="text-right">{{ post.id }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Uploader</span>
              <span class="text-right break-all">{{ uploaderName }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Date</span>
              <span class="text-right">{{ post.created_at ? new Date(post.created_at).toLocaleString() : 'Unknown' }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Approver</span>
              <span class="text-right break-all">{{ approverName }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Size</span>
              <span class="text-right">{{ sizeInfo }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Source</span>
              <button
                v-if="originalSourceIsUrl"
                @click="openExternal(post.original_source)"
                class="text-right text-pink-400 hover:text-pink-300 hover:underline break-all"
                :title="post.original_source"
              >
                {{ originalSourceLabel }}
              </button>
              <span v-else class="text-right break-all">{{ originalSourceLabel }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Rating</span>
              <span class="text-right capitalize">{{ getRatingFromCode(post.rating) }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Score</span>
              <span class="text-right">{{ post.score ?? 0 }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Favorites</span>
              <span class="text-right">{{ post.fav_count ?? 'Unknown' }}</span>
            </li>
            <li class="flex justify-between gap-3">
              <span class="text-gray-400 shrink-0">Status</span>
              <span class="text-right">{{ postStatus }}</span>
            </li>
          </ul>
        </details>

        <!-- Plugin sections (api.ui.addToSlot('post.details')) -->
        <PluginSlot name="post.details" class="space-y-4" :slot-props="{ post }" />
      </div>
    </div>

    <!-- Tag feedback: a short note that pops where the tag was tapped, sits
         solid for a beat, then fades downward. Teleported so the sidebar's
         scroll container cannot clip it. -->
    <Teleport to="body">
      <div
        v-if="tagPop"
        :key="tagPop.id"
        data-tag-pop
        class="pr-tag-pop fixed z-[100] pointer-events-none whitespace-nowrap rounded-md border border-pink-600/60 bg-gray-900/95 px-2 py-1 text-xs text-white shadow-lg"
        :style="{ left: tagPop.x + 'px', top: tagPop.y + 'px' }"
      >
        {{ tagPop.text }}
      </div>
    </Teleport>
    <TagRadialMenu v-if="tagMenu" :tag="tagMenu.tag" :x="tagMenu.x" :y="tagMenu.y" :artist="tagMenu.artist" @pick="onTagAction" @share="onTagShare" @close="tagMenu = null" />
  </div>
</template>

<script>
import TagSection from './TagSection.vue';
import { normalizeMedia } from '../services/mediaKinds';
import { profileKey } from '../services/profileKey.js';
import TagRadialMenu from './TagRadialMenu.vue';
import { setShare } from '../services/favoriteShare.js';
import { refreshFavMarks } from '../services/favMarks.js';
import StorageService from '../services/StorageService';
import { setChangeSource } from '../services/changeLog';
import RecommendationSystem from '../services/RecommendationSystem';
import { getPostNote } from '../services/postNotes';
import { cycleCap, CAP_LEVELS } from '../services/tagCaps';
import { nextTagLists, toggleFavoriteArtist, toggleFavoriteTag, TAG_ACTION_MESSAGES } from '../services/tagActions';
import { liveCategoriesMixin } from '../mixins/liveCategoriesMixin';
import { artistName, characterLine, ratingInfo } from '../services/feedInfo';
import PluginSlot from './plugins/PluginSlot.vue';
import { Share2 } from 'lucide-vue-next';
import { isTauri } from '../services/DownloadService';
import { copyToClipboard, isMobilePlatform } from '../services/ShareService';
import { useSettingsStore } from '../stores/settings';
import { useInteractionsStore } from '../stores/interactions';

export default {
  name: 'PostDetailsSidebar',
  mixins: [liveCategoriesMixin],
  components: { TagSection, Share2, PluginSlot, TagRadialMenu },
  props: {
    show: Boolean,
    post: Object,
  },
  emits: ['report-block', 'share'],
  data() {
    return {
      sideRight: (() => { try { return localStorage.getItem(profileKey('booru-tags-side')) === 'right'; } catch { return false; } })(),
      linkCopied: false,
      tagPop: null,
      tagMenu: null,
    };
  },
  computed: {
    myNote() { return this.show ? getPostNote(this.post) : ''; },
    // Russian names next to tags on every booru except Pixiv (its tags are shown in English)
    trRu() { return !/pixiv\.net/i.test(String((this.post && this.post.source) || '')); },
    uploaderName() {
      if (!this.post) return 'Unknown';
      // owner (Gelbooru) / author (Moebooru) cover posts stored before those
      // fields were mapped to uploader_name
      return this.post.uploader_name || this.post.owner || this.post.author || 'Unknown';
    },
    approverName() {
      if (!this.post) return 'None';
      if (this.post.approver_name) return this.post.approver_name;
      if (this.post.approver_id) return `User #${this.post.approver_id}`;
      return 'None';
    },
    sizeInfo() {
      const parts = [this.formatFileSize(this.post.file_size)];
      if (this.post.file_ext) parts.push(`.${this.post.file_ext.toLowerCase()}`);
      const w = this.post.image_width || this.post.width;
      const h = this.post.image_height || this.post.height;
      if (w && h) parts.push(`(${w}×${h})`);
      return parts.join(' ');
    },
    originalSourceIsUrl() {
      return /^https?:\/\//i.test(this.post?.original_source || '');
    },
    originalSourceLabel() {
      const src = this.post?.original_source;
      if (!src) return 'None';
      if (this.originalSourceIsUrl) {
        try {
          return new URL(src).hostname.replace(/^www\./, '');
        } catch {
          return src;
        }
      }
      return src;
    },
    postStatus() {
      if (!this.post) return 'Unknown';
      if (this.post.is_deleted) return 'Deleted';
      if (this.post.is_banned) return 'Banned';
      if (this.post.is_flagged) return 'Flagged';
      if (this.post.is_pending) return 'Pending';
      if (typeof this.post.status === 'string' && this.post.status) {
        return this.post.status.charAt(0).toUpperCase() + this.post.status.slice(1);
      }
      return 'Active';
    },
    summaryRating() { return ratingInfo(this.post?.rating); },
    summaryArtist() { return artistName(this.post); },
    summaryCharacter() { return characterLine(this.post); },
    booruName() {
      const source = this.post?.source;
      if (!source) return 'Unknown';
      try {
        const host = new URL(source).hostname.toLowerCase();
        if (host.endsWith('donmai.us')) return 'Danbooru';
        if (host.endsWith('gelbooru.com')) return 'Gelbooru';
        if (host.endsWith('safebooru.org')) return 'Safebooru';
        if (host.endsWith('konachan.com') || host.endsWith('konachan.net')) return 'Konachan';
        if (host.endsWith('yande.re')) return 'Yande.re';
        const label = host.replace(/^www\./, '').split('.')[0];
        return label.charAt(0).toUpperCase() + label.slice(1);
      } catch {
        return source.charAt(0).toUpperCase() + source.slice(1);
      }
    },
    isMobile() {
      return isMobilePlatform();
    },
    postUrl() {
      if (!this.post) return null;
      return this.post.post_url || (this.post.id ? `https://danbooru.donmai.us/posts/${this.post.id}` : null);
    },
  },
  methods: {
    // Tapping a tag in this sidebar whitelists it: the tag becomes a
    // mandatory filter for the next feed fetch, which is the fast path from
    // "I like what this post has" to "show me more of it". The feed is
    // refreshed straight away so the new filter is visible without an
    // Apply Settings round trip.
    // Tapping a tag opens the round menu around the finger
    openTagMenu(tag, event) {
      if (!tag) return;
      const e = event || {};
      const artist = String((this.tagGroups && this.tagGroups.artist) || '').split(/\s+/).includes(tag);
      this.tagMenu = { tag, artist, x: Number.isFinite(e.clientX) ? e.clientX : window.innerWidth / 2, y: Number.isFinite(e.clientY) ? e.clientY : window.innerHeight / 2 };
    },
    onTagShare({ kind, name, pct }) {
      setShare(kind, name, pct);
      refreshFavMarks(true);
    },
    async onTagAction(action) {
      const menu = this.tagMenu;
      this.tagMenu = null;
      if (!menu) return;
      const { tag } = menu;
      const pseudoEvent = { clientX: menu.x, clientY: menu.y };
      if (action === 'preview') {
        // Several arts of this author/tag in a grid, to judge before adding to favourites
        this.$router.push({ name: 'Browse', query: { tags: tag, title: tag.replace(/_/g, ' '), dan: '1', tabs: '1' } });
        return;
      }
      if (action === 'cap') {
        const lv = cycleCap(tag);
        const info = CAP_LEVELS.find(l => l.level === lv);
        this.showTagPop(lv ? `⬇ «${tag}»: ${info.label}` : `«${tag}»: без ограничений`, pseudoEvent);
        return;
      }
      if (action === 'favoriteArtist') {
        try {
          const prefs = (await StorageService.getPreferences()) || {};
          const res = toggleFavoriteArtist(prefs, tag);
          setChangeSource('меню тега');
          await StorageService.storePreferences({ favoriteArtists: res.favoriteArtists });
          RecommendationSystem.updateUserProfile().catch(() => {});
          this.showTagPop(res.added ? `⭐ «${tag}» — любимый автор` : `«${tag}» убран из любимых`, pseudoEvent);
        } catch { /* ignore */ }
        return;
      }
      if (action === 'favoriteTag') {
        try {
          const prefs = (await StorageService.getPreferences()) || {};
          const res = toggleFavoriteTag(prefs, tag);
          setChangeSource('меню тега');
          await StorageService.storePreferences({ favoriteTags: res.favoriteTags });
          this.showTagPop(res.added ? `💖 «${tag}» — любимый тег` : `«${tag}» убран из любимых тегов`, pseudoEvent);
        } catch { /* ignore */ }
        return;
      }
      if (action === 'search') { this.addTagToWhitelist(tag, pseudoEvent); return; }
      const settings = useSettingsStore();
      try {
        if (action === 'block') settings.addBlacklistTag(tag);
        const prefs = (await StorageService.getPreferences()) || {};
        setChangeSource('меню тега');
        await StorageService.storePreferences(nextTagLists(prefs, action, tag));
        if (this.post) useInteractionsStore().logInteraction({ postId: this.post.id, type: 'tagTap', value: action === 'dislike' || action === 'block' ? -1 : 1, metadata: { post: this.post, tag } });
        RecommendationSystem.updateUserProfile().catch(() => {});
      } catch { /* the tap still gets its feedback below */ }
      this.showTagPop(TAG_ACTION_MESSAGES[action](tag), pseudoEvent);
    },
    addTagToWhitelist(tag, event) {
      if (!tag) return;
      const settings = useSettingsStore();
      const alreadyWhitelisted = settings.whitelistTags.includes(tag);
      if (this.post) useInteractionsStore().logInteraction({ postId: this.post.id, type: 'tagTap', value: 1, metadata: { post: this.post, tag } });
      settings.addWhitelistTag(tag);
      this.showTagPop(
        alreadyWhitelisted ? `${tag} is already whitelisted` : `Added ${tag} to whitelist`,
        event
      );
      this.refreshFeed();
    },
    // Feedback under the finger: solid for ~1s, then fades out while it
    // drifts down. A new tap replaces it and restarts the animation.
    showTagPop(text, event) {
      const x = event && Number.isFinite(event.clientX) ? event.clientX : window.innerWidth / 2;
      const y = event && Number.isFinite(event.clientY) ? event.clientY : window.innerHeight / 2;
      this.tagPop = {
        id: Date.now(),
        text,
        x: Math.round(x),
        // keep the bubble on screen when the tag sits near the top edge
        y: Math.round(Math.max(y, 44)),
      };
      // The bubble is centred on the cursor, so a long message near the
      // left edge would hang off the window; nudge it fully inside.
      // Measure the laid-out width (offsetWidth ignores the transform):
      // the fade animation may not have applied its translate(-50%) yet.
      // The correction goes back into tagPop.x — an imperative style write
      // would be clobbered by the next re-render of this sidebar.
      this.$nextTick(() => {
        const el = document.querySelector('[data-tag-pop]');
        if (!el || !this.tagPop) return;
        const half = el.offsetWidth / 2;
        const popX = this.tagPop.x;
        let dx = 0;
        if (popX - half < 8) dx = 8 - (popX - half);
        else if (popX + half > window.innerWidth - 8) {
          dx = (window.innerWidth - 8) - (popX + half);
        }
        if (dx !== 0) this.tagPop.x = Math.round(popX + dx);
      });
      clearTimeout(this._tagPopTimer);
      this._tagPopTimer = setTimeout(() => {
        this.tagPop = null;
      }, 1700);
    },
    // Re-run the feed's query with the updated whitelist. Only the feed
    // reads it, and only a route change makes it refetch.
    refreshFeed() {
      if (this.$route.name !== 'Home') return;
      const settings = useSettingsStore();
      const query = {
        images: settings.mediaType.images ? '1' : '0',
        videos: settings.mediaType.videos ? '1' : '0',
        gifs: normalizeMedia(settings.mediaType).gifs ? '1' : '0',
        whitelist: settings.whitelistTags.join(','),
        blacklist: settings.activeBlacklist.join(','),
      };
      if (JSON.stringify(this.$route.query) === JSON.stringify(query)) return;
      this.$router.replace({ name: 'Home', query });
    },
    getRatingFromCode(code) {
      if (!code) return 'Unknown';
      const map = { 'g': 'General', 's': 'Sensitive', 'q': 'Questionable', 'e': 'Explicit' };
      return map[code] || code;
    },
    formatFileSize(bytes) {
      if (!bytes) return 'Unknown size';
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
    },
    async openExternal(url) {
      if (!url) return;
      // Tauri webviews don't handle target=_blank; route through the opener
      // plugin so the OS default browser is used on desktop and Android.
      if (isTauri()) {
        try {
          const { openUrl } = await import('@tauri-apps/plugin-opener');
          await openUrl(url);
          return;
        } catch (e) {
          console.error('[PostDetails] Failed to open via Tauri opener:', e);
        }
      }
      window.open(url, '_blank', 'noopener');
    },
    openInBrowser() {
      this.openExternal(this.postUrl);
    },
    share() {
      if (!this.post) return;
      // Phones get the share sheet; desktop keeps the old one-tap copy.
      if (this.isMobile) {
        this.$emit('share', this.post);
        return;
      }
      this.copyLink();
    },
    async copyLink() {
      if (!this.post) return;
      const copied = await copyToClipboard(this.postUrl);
      if (!copied) return;
      this.linkCopied = true;
      setTimeout(() => {
        this.linkCopied = false;
      }, 1500);
    }
  }
}
</script>

<style>
/* Tag-tap feedback. Global (not scoped) because the bubble is teleported to
   <body>; the pr-tag-pop prefix keeps it out of everyone else's way. */
.pr-tag-pop {
  transform: translate(-50%, -130%);
  animation: pr-tag-pop-fade 1.7s ease forwards;
}
@keyframes pr-tag-pop-fade {
  0% {
    opacity: 0;
    transform: translate(-50%, -105%);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -130%);
  }
  /* hold solid for about a second, right where the tag was tapped */
  65% {
    opacity: 1;
    transform: translate(-50%, -130%);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -60%);
  }
}
</style>
