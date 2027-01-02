<!--
  A round menu that opens around the tapped tag: five actions on a circle.
  Emits 'pick' with the action id and 'close'.
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[80]" role="dialog" aria-label="Действия с тегом" data-tag-radial @click.self="$emit('close')">
      <div class="sheet-backdrop absolute inset-0 bg-black/50" @click="$emit('close')"></div>
      <div class="radial-burst absolute" :style="{ left: cx + 'px', top: cy + 'px' }">
        <div class="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-gray-900/95 border border-pink-600 flex items-center justify-center text-center px-2 text-xs font-medium text-white break-all leading-tight" data-tag-radial-center>{{ tag.replace(/_/g, ' ') }}</div>
        <button
          v-for="(item, i) in items"
          :key="item.id"
          type="button"
          class="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-gray-800 border border-gray-600 active:bg-pink-600 text-white flex flex-col items-center justify-center shadow-lg"
          :style="{ left: pos[i].x + 'px', top: pos[i].y + 'px' }"
          :data-tag-action="item.id"
          @click="$emit('pick', item.id)"
        >
          <span class="text-xl leading-none">{{ item.icon }}</span>
          <span class="text-[10px] mt-0.5 leading-none">{{ item.label }}</span>
        </button>
      </div>
      <div class="absolute left-4 right-4 bottom-24 bg-gray-900/95 border border-gray-700 rounded-2xl p-3 text-sm" @click.stop>
        <div class="flex items-center justify-between mb-1">
          <span class="text-gray-300">{{ artist ? 'Автор' : 'Тег' }} · % в ленте</span>
          <span class="font-medium text-amber-300">{{ shareText }}</span>
        </div>
        <input type="range" min="0.1" max="100" step="0.1" :value="pct" class="w-full" @input="pct = Number($event.target.value)" @change="$emit('share', { kind: artist ? 'artists' : 'tags', name: tag, pct })" />
        <p class="text-[11px] text-gray-500 mt-1">Не больше этой доли арта в одной порции ленты. Меньше 1% — не чаще одного арта на порцию.</p>
        <div class="flex items-center justify-between mt-3 mb-1">
          <span class="text-gray-300">Вес: −100 меньше · +100 первым</span>
          <span class="font-medium text-amber-300">{{ weight > 0 ? '+' : '' }}{{ weight }}</span>
        </div>
        <input type="range" min="-100" max="100" step="1" :value="weight" class="w-full" @input="weight = Number($event.target.value)" @change="saveWeight" />
        <p class="text-[11px] text-gray-500 mt-1">{{ weightText }}</p>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { TAG_ACTIONS, ARTIST_ACTION, FAVORITE_TAG_ACTION, CAP_ACTION } from '../services/tagActions';
import { loadShare, loadWeight, setWeight, weightCapPct } from '../services/favoriteShare.js';
import StorageService from '../services/StorageService';
import { refreshFavMarks } from '../services/favMarks.js';

const RADIUS = 104;
const EDGE = RADIUS + 44;

export default {
  name: 'TagRadialMenu',
  props: {
    tag: { type: String, required: true },
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    artist: { type: Boolean, default: false },
  },
  emits: ['pick', 'close', 'share'],
  async mounted() {
    // Suggest a share from how the user treated THIS tag only; no match or a manual value keeps the current one
    if (this.artist || loadShare().tags[String(this.tag).trim().toLowerCase()]) return;
    try {
      const prefs = (await StorageService.getPreferences()) || {};
      const t = String(this.tag).trim().toLowerCase();
      const has = list => (Array.isArray(list) ? list : []).some(x => String(x).trim().toLowerCase() === t);
      if (has(prefs.boostedTags)) { this.pct = 30; return; }
      // Proportional: each like and favorite of this tag raises the share, each dislike lowers it
      const tagOf = post => ` ${String(post?.tag_string || '').toLowerCase()} ${String(post?.tag_string_artist || '').toLowerCase()} `;
      const count = async type => ((await StorageService.getInteractions(type).catch(() => [])) || [])
        .filter(i => i && i.metadata && i.metadata.post && tagOf(i.metadata.post).includes(` ${t} `)).length;
      const [likes, favs, dislikes] = await Promise.all([count('like'), count('favorite'), count('dislike')]);
      if (likes + favs > 0) this.pct = Math.min(30, 3 + 3 * likes + 9 * favs);
      else if (dislikes > 0) this.pct = Math.max(0.5, 3 - dislikes);
    } catch { /* keep current */ }
  },
  methods: {
    saveWeight() { setWeight(this.artist ? 'artists' : 'tags', this.tag, this.weight); refreshFavMarks(true); },
  },
  data() {
    const kind = this.artist ? 'artists' : 'tags';
    const cur = loadShare()[kind][String(this.tag).trim().toLowerCase()];
    const wcur = (loadWeight()[kind] || {})[String(this.tag).trim().toLowerCase()] || 0;
    return { pct: cur || 10, weight: wcur };
  },
  computed: {
    shareText() { return this.pct >= 100 ? 'без ограничения' : `${Math.round(this.pct * 10) / 10}%`; },
    weightText() { const w = this.weight; if (w < 0) return `показывать примерно ${Math.round(weightCapPct(w) * 10) / 10}% арта`; if (w > 0) return 'ставить в начало порции'; return 'обычный вес'; },
    items() { return [...TAG_ACTIONS, this.artist ? ARTIST_ACTION : FAVORITE_TAG_ACTION, CAP_ACTION]; },
    // Keep the whole circle on the screen
    cx() { return Math.min(Math.max(this.x, EDGE), Math.max(EDGE, window.innerWidth - EDGE)); },
    cy() { return Math.min(Math.max(this.y, EDGE), Math.max(EDGE, window.innerHeight - EDGE)); },
    pos() {
      const n = this.items.length;
      return this.items.map((_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        return { x: Math.cos(angle) * RADIUS, y: Math.sin(angle) * RADIUS };
      });
    },
  },
};
</script>
