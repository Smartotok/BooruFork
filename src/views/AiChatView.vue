<template>
  <div class="fixed inset-0 bg-gray-950">
    <AiAssistantSheet :post="null" mode="chat" :full="true" :preset="preset" @close="$router.back()" />
  </div>
</template>

<script>
import AiAssistantSheet from '../components/AiAssistantSheet.vue';
export default {
  name: 'AiChatView',
  components: { AiAssistantSheet },
  data() { return { preset: '' }; },
};
</script>
