<!--
  Bottom sheet behind the "..." button on the feed: comments plus the
  Danbooru pages (profile, explore, pools, forum, ...), all shown in the app.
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
          @click="choose(item)"
        >
          <span class="w-6 text-center">{{ item.icon }}</span>
          <span class="text-base">{{ item.label }}</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script>

export default {
  name: 'MoreMenuSheet',
  emits: ['close', 'comments', 'profile'],
  data() {
    return {
      items: [
        { icon: '👤', label: 'Профиль', action: 'profile' },
        { icon: '🧭', label: 'Изучать', to: { name: 'Browse', query: { tags: 'order:rank', title: 'Изучать', tabs: '0', dan: '1' } } },
        { icon: '🖼️', label: 'Пулы', to: { name: 'Collection', params: { kind: 'pools' } } },
        { icon: '🗨️', label: 'Форум', to: { name: 'Collection', params: { kind: 'forum' } } },
        { icon: '🔍', label: 'Художники', to: { name: 'Collection', params: { kind: 'artists' } } },
        { icon: '❤️', label: 'Избранные', to: { name: 'Collection', params: { kind: 'favorites' } } },
        { icon: '🗂️', label: 'Избранные сборники', to: { name: 'Collection', params: { kind: 'favgroups' } } },
        { icon: '🔎', label: 'Поисковые запросы', to: { name: 'Collection', params: { kind: 'saved' } } },
        { icon: '#️⃣', label: 'Чёрный список тегов', to: { name: 'Collection', params: { kind: 'blacklist' } } },
      ],
    };
  },
  methods: {
    choose(item) {
      if (item.action === 'profile') { this.$emit('profile'); return; }
      this.$emit('close');
      this.$router.push(item.to);
    },
  },
};
</script>
