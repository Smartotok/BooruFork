<template>
  <img
    v-bind="$attrs"
    referrerpolicy="no-referrer"
    :src="resolvedSrc"
    @load="onImgLoad($event)"
    @error="onImgError($event)"
  >
</template>

<script>
import {
  getDisplayableMediaUrl,
  releaseDisplayableMediaUrl,
} from '../services/mediaUrl.js';

export default {
  name: 'BooruImage',
  inheritAttrs: false,
  emits: ['load', 'error'],
  props: {
    src: {
      type: String,
      default: '',
    },
  },
  data() {
    return {
      resolvedSrc: '',
      resolveGeneration: 0,
      disposed: false,
      attempts: 0,
      retryTimer: null,
      watchdog: null,
    };
  },
  watch: {
    src: {
      immediate: true,
      handler() {
        this.attempts = 0;
        clearTimeout(this.retryTimer);
        this.resolveSrc();
      },
    },
  },
  beforeUnmount() {
    this.disposed = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.watchdog);
    this.resolveGeneration++;
    releaseDisplayableMediaUrl(this.resolvedSrc);
  },
  methods: {
    // A slow or flaky booru often fails the first request and serves the second:
    // try again a couple of times before reporting the image as broken.
    retryOrFail(payload) {
      if (this.disposed || !this.src || this.attempts >= 2) { this.$emit('error', payload); return; }
      this.attempts += 1;
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => { if (!this.disposed) this.resolveSrc(); }, 1200 * this.attempts);
    },
    onImgLoad(event) { clearTimeout(this.watchdog); this.$emit('load', event); },
    onImgError(event) { clearTimeout(this.watchdog); this.retryOrFail(event); },
    async resolveSrc() {
      const requestedSrc = this.src;
      const generation = ++this.resolveGeneration;
      releaseDisplayableMediaUrl(this.resolvedSrc);
      this.resolvedSrc = '';

      if (!requestedSrc) return;

      try {
        // First try: direct for Gelbooru; after a failed load the native route (with Referer)
        const resolvedSrc = await getDisplayableMediaUrl(requestedSrc, { directFirst: this.attempts === 0 });
        if (this.disposed || generation !== this.resolveGeneration) {
          releaseDisplayableMediaUrl(resolvedSrc);
          return;
        }
        this.resolvedSrc = resolvedSrc;
        // A direct load that neither finishes nor fails is retried through the native route
        clearTimeout(this.watchdog);
        if (this.attempts === 0 && resolvedSrc === requestedSrc && /gelbooru\.com/i.test(requestedSrc)) {
          this.watchdog = setTimeout(() => { if (!this.disposed && generation === this.resolveGeneration) this.retryOrFail(new Error('direct load stalled')); }, 12000);
        }
      } catch (error) {
        if (this.disposed || generation !== this.resolveGeneration) return;
        console.error('[BooruImage] Failed to load media:', requestedSrc, error);
        this.retryOrFail(error);
      }
    },
  },
};
</script>
