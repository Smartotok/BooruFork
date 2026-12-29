<template>
  <img
    v-bind="$attrs"
    :referrerpolicy="noReferrer ? 'no-referrer' : null"
    :src="resolvedSrc"
    @load="onImgLoad($event)"
    @error="onImgError($event)"
  >
</template>

<script>
import {
  getDisplayableMediaUrl,
  isGelbooruDirect,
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
  computed: {
    // Only Gelbooru is asked without a Referer (and only on the first, direct try)
    noReferrer() { return this.attempts === 0 && isGelbooruDirect(this.src); },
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
      // Gelbooru answers quickly or not at all: retry sooner there
      const gelbooru = /gelbooru\.com/i.test(String(this.src));
      this.retryTimer = setTimeout(() => { if (!this.disposed) this.resolveSrc(); }, (gelbooru ? 300 : 1200) * this.attempts);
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
          // Gelbooru: a stalled direct load moves to the other route after 6 s (was 25 s), so the picture is not left waiting
          this.watchdog = setTimeout(() => { if (!this.disposed && generation === this.resolveGeneration) this.retryOrFail(new Error('direct load stalled')); }, 6000);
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
