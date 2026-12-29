<template>
  <!-- Top bar of the TikTok layout: Favorites · Subscriptions · For you (current) -->
  <div class="tt-tabs fixed top-0 left-0 right-0 z-[14] flex justify-center gap-6 pt-3 text-base font-semibold pointer-events-none" :class="chromeClass" style="padding-top: calc(0.75rem + env(safe-area-inset-top, 0))">
    <button class="pointer-events-auto text-white/60" @click="$emit('favorites')">Избранное</button>
    <button class="pointer-events-auto text-white/60" @click="$emit('subscriptions')">Подписки</button>
    <span class="relative text-white">Для вас<span class="absolute left-1/2 -translate-x-1/2 -bottom-1 w-6 h-0.5 bg-white rounded"></span></span>
  </div>
</template>

<script>
export default {
  name: 'TtTabs',
  props: { chromeClass: { type: [String, Object, Array], default: '' } },
  emits: ['favorites', 'subscriptions'],
};
</script>
