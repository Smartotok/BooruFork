<!--
  Left side of the feed: a compact card over the picture with who drew it,
  which character it shows, the rating, the score and the source. Tapping it
  opens the full details panel.
-->
<template>
  <button
    type="button"
    class="fixed left-3 z-[15] max-w-[62%] text-left rounded-xl bg-black/60 backdrop-blur-sm px-3 py-2 active:bg-black/80 transition-colors"
    :style="{ bottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0))' }"
    data-feed-info
    @click="$emit('open')"
  >
    <div v-if="post.offline" class="text-[11px] text-amber-300 mb-1">📴 Без интернета</div>
    <div class="flex items-center gap-2">
      <span class="shrink-0 w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center" :class="rating.color" :title="rating.label">{{ rating.letter }}</span>
      <span class="tt-author font-semibold text-sm truncate">{{ artist || 'Неизвестный автор' }}<span v-if="favArtist" class="text-amber-300"> ⭐</span></span>
    </div>
    <button v-if="artist && !favArtist" type="button" class="tt-follow" @click.stop="follow">+ Подписаться</button>
    <div v-if="character" class="text-xs text-gray-300 truncate mt-0.5">{{ character }}<span v-if="favChar" class="text-amber-300"> ⭐</span></div>
    <div v-if="copyrightLine" class="text-[11px] text-gray-400 truncate">{{ copyrightLine }}<span v-if="favCopy" class="text-amber-300"> ⭐</span></div>
    <div class="flex items-center gap-3 text-xs text-gray-400 mt-1">
      <span>★ {{ post.score ?? 0 }}</span>
      <span v-if="post.fav_count != null">♥ {{ post.fav_count }}</span>
      <span class="text-pink-300 truncate">{{ source }}</span>
    </div>
  </button>
</template>

<script>
import { artistName, characterLine, ratingInfo, sourceLabel } from '../services/feedInfo';
import StorageService from '../services/StorageService';
import { refreshFavMarks, isFavArtist, anyFavTag } from '../services/favMarks.js';
import { liveCategoriesMixin } from '../mixins/liveCategoriesMixin';

export default {
  name: 'FeedPostInfo',
  mixins: [liveCategoriesMixin],
  props: { post: { type: Object, required: true } },
  emits: ['open'],
  data() { return { tick: 0 }; },
  async mounted() { await refreshFavMarks(); this.tick++; },
  methods: {
    async follow() {
      const name = String(this.tagGroups.artist || '').split(/\s+/)[0]; if (!name) return;
      try { const p = (await StorageService.getPreferences()) || {}; const list = Array.from(new Set([...(p.favoriteArtists || []), name])); await StorageService.storePreferences({ favoriteArtists: list }); await refreshFavMarks(true); this.tick++; } catch { /* ignore */ }
    },
  },
  computed: {
    favArtist() { void this.tick; return !!this.artist && isFavArtist(this.tagGroups.artist.split(/\s+/)[0]); },
    copyrightLine() { return String(this.tagGroups.copyright || '').split(/\s+/).filter(Boolean).slice(0, 2).map(t => t.replace(/_/g, ' ')).join(', '); },
    favCopy() { void this.tick; return anyFavTag(this.tagGroups.copyright); },
    favChar() { void this.tick; return anyFavTag(this.tagGroups.character); },
    artist() { return artistName({ tag_string_artist: this.tagGroups.artist }); },
    character() { return characterLine({ tag_string_character: this.tagGroups.character }); },
    rating() { return ratingInfo(this.post.rating); },
    source() { return sourceLabel(this.post.source); },
  },
};
</script>
