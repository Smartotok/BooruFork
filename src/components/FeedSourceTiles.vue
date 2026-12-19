<!--
  Right side of the feed: one small tile per active source. The tile of the
  source the open post came from is lit up. Shown only with several sources.
-->
<template>
  <div v-if="tiles.length > 1" class="flex flex-col items-center gap-1.5" data-feed-sources>
    <div
      v-for="tile in tiles"
      :key="tile.url"
      class="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold backdrop-blur-sm transition-all"
      :class="tile.current ? 'bg-pink-600 text-white ring-2 ring-pink-300 scale-105' : 'bg-black/60 text-gray-400'"
      :title="tile.label"
    >{{ tile.badge }}</div>
  </div>
</template>

<script>
import BooruService from '../services/BooruService';
import { sameSource, sourceBadge, sourceLabel } from '../services/feedInfo';

export default {
  name: 'FeedSourceTiles',
  props: { post: { type: Object, default: null } },
  data() { return { sources: [] }; },
  async mounted() {
    try {
      await BooruService.initialize();
      this.sources = BooruService.activeSources.filter(Boolean);
    } catch { /* tiles are optional */ }
  },
  computed: {
    tiles() {
      return this.sources.map(source => {
        const label = sourceLabel(source.url, source.name);
        return {
          url: source.url,
          label,
          badge: sourceBadge(label),
          current: !!this.post && sameSource(this.post.source, source.url),
        };
      });
    },
  },
};
</script>
