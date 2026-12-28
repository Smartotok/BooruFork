<template>
  <div class="fixed inset-0 bg-gray-950 flex flex-col">
    <div class="flex items-center gap-2 px-3 py-2 bg-gray-900 text-sm">
      <span class="text-gray-400 shrink-0">Режим</span>
      <select :value="presetName" class="min-w-0 flex-1 bg-gray-800 rounded-lg px-2 py-1 text-white" @change="switchPreset($event.target.value)">
        <option v-for="n in names" :key="n" :value="n">{{ n }}</option>
      </select>
    </div>
    <div class="min-h-0 flex-1">
      <AiAssistantSheet :key="rev" :post="null" mode="chat" :full="true" :preset="preset" @close="$router.back()" />
    </div>
  </div>
</template>

<script>
import AiAssistantSheet from '../components/AiAssistantSheet.vue';
import { loadPresets, applyPreset, loadUi } from '../services/aiUi.js';
export default {
  name: 'AiChatView',
  components: { AiAssistantSheet },
  data() {
    const names = Object.keys(loadPresets());
    // Show the mode that is active now: the roleplay preset when RP is on, otherwise the first one
    const active = loadUi().rpOnly ? names.find(n => loadPresets()[n].rpOnly) : names.find(n => !loadPresets()[n].rpOnly);
    return { preset: '', rev: 0, names, presetName: active || names[0] || 'Обычный' };
  },
  methods: {
    // Switching the mode rewrites the chat's UI settings and remounts the chat with them
    switchPreset(name) {
      if (!applyPreset(name)) return;
      this.presetName = name;
      this.rev++;
    },
  },
};
</script>
