<!--
  Bottom sheet behind the "..." button on the feed: comments plus shortcuts
  to the Danbooru pages (profile, explore, pools, forum, ...). The Danbooru
  pages open in the system browser, where the user is signed in.
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="More">
      <div class="absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="relative bg-gray-900 rounded-t-2xl border-t border-gray-700 shadow-2xl max-h-[80vh] overflow-y-auto pb-6">
        <div class="w-10 h-1 bg-gray-600 rounded-full mx-auto my-3"></div>
        <button
          class="w-full flex items-center gap-4 px-6 py-3 text-left text-white hover:bg-gray-800"
          @click="$emit('comments')"
        >
          <span class="w-6 text-center">💬</span>
          <span class="text-base">Комментарии</span>
        </button>
        <button
          v-for="item in items"
          :key="item.path"
          class="w-full flex items-center gap-4 px-6 py-3 text-left text-white hover:bg-gray-800"
          @click="item.path ? open(item.path) : $emit('profile')"
        >
          <span class="w-6 text-center">{{ item.icon }}</span>
          <span class="text-base">{{ item.label }}</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { openExternalUrl } from '../services/ShareService.js';

export default {
  name: 'MoreMenuSheet',
  props: {
    // Base URL of the Danbooru site to link to
    baseUrl: { type: String, default: 'https://danbooru.donmai.us' },
  },
  emits: ['close', 'comments', 'profile'],
  data() {
    return {
      items: [
        { icon: '👤', label: 'Профиль', path: '' },
        { icon: '🧭', label: 'Изучать', path: '/explore/posts/popular' },
        { icon: '🖼️', label: 'Пулы', path: '/pools' },
        { icon: '🗨️', label: 'Форум', path: '/forum_topics' },
        { icon: '🔍', label: 'Художники', path: '/artists' },
        { icon: '❤️', label: 'Избранные', path: '/favorites' },
        { icon: '🗂️', label: 'Избранные сборники', path: '/favorite_groups' },
        { icon: '🔎', label: 'Поисковые запросы', path: '/saved_searches' },
        { icon: '#️⃣', label: 'Чёрный список тегов', path: '/settings' },
      ],
    };
  },
  methods: {
    open(path) {
      openExternalUrl(this.baseUrl.replace(/\/+$/, '') + path);
      this.$emit('close');
    },
  },
};
</script>
