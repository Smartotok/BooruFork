<!-- A labelled on/off switch row used by the feed settings panel. -->
<template>
  <div class="flex items-center justify-between gap-3 py-2">
    <div class="min-w-0">
      <div class="text-sm font-medium" :class="disabled ? 'text-gray-500' : ''">{{ label }}</div>
      <div v-if="hint" class="text-xs text-gray-400">{{ hint }}</div>
    </div>
    <button
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :disabled="disabled"
      class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
      :class="modelValue ? 'bg-pink-600' : 'bg-gray-600'"
      @click="$emit('update:modelValue', !modelValue)"
    >
      <span class="inline-block h-4 w-4 transform rounded-full bg-white transition" :class="modelValue ? 'translate-x-6' : 'translate-x-1'"></span>
    </button>
  </div>
</template>

<script>
export default {
  name: 'ToggleRow',
  props: {
    modelValue: Boolean,
    label: { type: String, required: true },
    hint: { type: String, default: '' },
    disabled: Boolean,
  },
  emits: ['update:modelValue'],
};
</script>
