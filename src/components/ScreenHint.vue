<template>
  <!-- One-time hint for a screen. A tap closes it; it is also turned off in Recommendation settings. -->
  <div class="fixed left-3 right-3 top-16 z-[55] rounded-xl bg-neutral-900/95 border border-sky-400/50 p-3 text-sm text-white shadow-xl" @click="$emit('close')">
    {{ text }}
    <span class="block text-xs text-neutral-400 mt-1">Нажмите, чтобы закрыть. Подсказки выключаются в настройках рекомендаций.</span>
  </div>
</template>

<script>
export default {
  name: 'ScreenHint',
  props: { text: { type: String, required: true } },
  emits: ['close'],
};
</script>
