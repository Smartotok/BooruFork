<!-- Full-screen view of a post's original file. Tap to switch between fit and full size. -->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[65] bg-black flex flex-col" role="dialog" aria-modal="true">
      <div class="flex items-center justify-between px-4 pb-2 text-white" style="padding-top: calc(0.75rem + env(safe-area-inset-top, 0));">
        <button class="text-2xl px-2" aria-label="Back" @click="$emit('close')">←</button>
        <span class="text-xs text-gray-400">{{ full ? 'Нажмите, чтобы уместить' : 'Нажмите, чтобы увеличить' }}</span>
      </div>
      <div class="flex-1 overflow-auto" style="touch-action: pan-x pan-y pinch-zoom;">
        <video v-if="isVideo" :src="url" controls autoplay loop playsinline class="w-full h-full object-contain"></video>
        <BooruImage
          v-else
          :src="url"
          alt=""
          :class="full ? 'max-w-none' : 'w-full h-full object-contain'"
          @click="full = !full"
        />
      </div>
    </div>
  </Teleport>
</template>

<script>
import BooruImage from './BooruImage.vue';

export default {
  name: 'OriginalImageSheet',
  components: { BooruImage },
  props: { post: { type: Object, required: true } },
  emits: ['close'],
  data() { return { full: false }; },
  computed: {
    url() { return this.post.file_url || this.post.large_file_url || this.post.sample_file_url || ''; },
    isVideo() { return /\.(mp4|webm|mov)(\?|$)/i.test(this.url) || ['mp4', 'webm'].includes(String(this.post.file_ext || '').toLowerCase()); },
  },
};
</script>
