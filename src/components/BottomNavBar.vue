<!--
  BooruRamen - A personalized booru browser
  Copyright (C) 2025 SoupDevs

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.
-->
<template>
  <div class="bf-nav fixed bottom-0 left-0 right-0 bg-black z-40 flex justify-center items-center border-t border-gray-700"
    style="padding-bottom: env(safe-area-inset-bottom, 0); height: calc(4rem + env(safe-area-inset-bottom, 0));"
  >
    <div class="flex w-full">
      <div :class="{ 'bf-active': area !== 'profile' }" @click="$emit('navigate-feed')" class="bf-item flex-1 flex justify-end items-center pr-10 text-lg text-white hover:text-pink-500 border-r border-gray-700 cursor-pointer">
        <span v-if="!noEmoji" class="bf-ico">🎞</span><span>Feed</span>
      </div>
      <router-link to="/profile" :class="{ 'bf-active': area === 'profile' }" class="bf-item flex-1 flex justify-start items-center pl-10 text-lg text-white hover:text-pink-500">
        <span v-if="!noEmoji" class="bf-ico">👤</span><span>Profile</span>
      </router-link>
    </div>
  </div>
</template>

<script>
import { emojiHidden } from '../i18n/index';
import { areaOf } from '../services/uiVersion.js';
export default {
  name: 'BottomNavBar',
  data() { return { noEmoji: emojiHidden() }; },
  computed: { area() { return areaOf(this.$route.path); } },
};
</script> 