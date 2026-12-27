<template>
  <div class="h-screen overflow-y-auto pb-16">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link
        to="/profile"
        class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1"
      >
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Likes</h1>
    </div>
    <div class="px-4 pt-3 flex gap-2">
      <button class="flex-1 py-2 rounded-xl text-sm" :class="tab === 'likes' ? 'bg-pink-600' : 'bg-gray-800'" @click="tab = 'likes'">Лайки</button>
      <button class="flex-1 py-2 rounded-xl text-sm" :class="tab === 'dl' ? 'bg-pink-600' : 'bg-gray-800'" @click="tab = 'dl'">Скачанные ({{ dl.length }})</button>
    </div>
    <div v-if="tab === 'dl'" class="px-4 pt-3 space-y-1">
      <button class="w-full py-2 rounded-xl bg-gray-800 text-sm" :disabled="scanBusy" @click="$refs.scanInput.click()">{{ scanBusy ? scanNote : '📂 Найти уже скачанные (выберите файлы из «Загрузки»)' }}</button>
      <template v-if="nativeOk">
        <button class="w-full py-2 rounded-xl bg-gray-800 text-sm" :disabled="scanBusy" @click="scanApp">🤖 Найти в папках приложения (Pictures, Movies, Download/Boorufork)</button>
        <button class="w-full py-2 rounded-xl bg-gray-800 text-sm" :disabled="scanBusy" @click="scanFolder">📁 Выбрать папку и найти в ней</button>
      </template>
      <input ref="scanInput" type="file" multiple accept="image/*,video/*" class="hidden" @change="scanFiles" />
      <p v-if="scanDone" class="text-xs text-gray-400">{{ scanDone }}</p>
    </div>
    <p v-if="tab === 'dl' && !dl.length" class="px-4 pt-3 text-xs text-gray-400">Здесь появятся арты, которые вы скачаете с этого момента (из любого источника). Что скачано раньше, приложение не помнит.</p>
    <div class="px-4 pt-3"><input v-model="q" class="w-full bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Поиск по тегам и авторам" /></div>
    <PostGrid :posts="shown" @post-clicked="onPostClicked" />
  </div>
</template>

<script>
import { setSearchSession } from '../services/searchSession.js';
import BooruService from '../services/BooruService';
import { nativeFilesAvailable, listMedia, pickFolder, listFolder, rememberFolder } from '../services/nativeTools.js';
import { loadDownloads, recordDownload } from '../services/downloadLog.js';
import PostGrid from '../components/PostGrid.vue';
import StorageService from '../services/StorageService';
import { postFilterMixin } from '../mixins/postFilterMixin';
import { useSettingsStore } from '../stores/settings';

export default {
  name: 'LikesView',
  mixins: [postFilterMixin],
  components: {
    PostGrid,
  },
  data() {
    return {
      posts: [],
      q: '',
      tab: 'likes',
      nativeOk: nativeFilesAvailable(), scanBusy: false, scanNote: '', scanDone: '',
      dl: [],
    };
  },
  computed: {
    shown() {
      const words = this.q.toLowerCase().split(/\s+/).filter(Boolean);
      const base = this.tab === 'dl' ? this.dl : this.posts;
      if (!words.length) return base;
      return base.filter(p => { const hay = ` ${p.tag_string || ''} ${p.tag_string_artist || ''} ${p.tag_string_character || ''} ${p.tag_string_copyright || ''} ${p.tag_string_general || ''} `.toLowerCase(); return words.every(w => hay.includes(w)); });
    },
    settingsVersion() {
      return useSettingsStore().settingsVersion;
    },
  },
  watch: {
    settingsVersion() {
      this.loadLikes();
    },
  },
  beforeRouteEnter(to, from, next) {
    next(vm => {
      vm.loadLikes();
    });
  },
  methods: {
    async runScan(names) {
      this.scanBusy = true; this.scanDone = '';
      try {
        const { matchFiles } = await import('../services/scanDownloads.js');
        const res = await matchFiles(names.map(name => ({ name })), BooruService.adapters || [], (d, n) => { this.scanNote = `Ищу… ${d} из ${n}`; });
        res.found.forEach(r => recordDownload(r.post));
        this.dl = loadDownloads().reverse().map(x => x.post);
        const byTags = res.found.filter(r => r.how === 'tags').length;
        this.scanDone = `Файлов: ${names.length}. Найдено артов: ${res.found.length}${byTags ? ` (по тегам из названия: ${byTags}, менее точно)` : ''}. Не найдено: ${res.missed.length}.`;
      } catch (err) { this.scanDone = 'Не удалось: ' + (err && err.message ? err.message : 'ошибка'); }
      this.scanBusy = false;
    },
    async scanApp() {
      const names = [];
      for (const pre of ['Pictures/Boorufork/', 'Movies/Boorufork/', 'Download/Boorufork/', 'Download/BooruRamen/']) names.push(...listMedia(pre).map(f => f.name));
      if (!names.length) { this.scanDone = 'В папках приложения ничего нет (или система не показывает файлы).'; return; }
      await this.runScan([...new Set(names)]);
    },
    async scanFolder() {
      const uri = await pickFolder();
      if (!uri) return;
      rememberFolder(uri);
      const names = listFolder(uri).filter(f => !f.isDir && /^(image|video)\//.test(f.mime)).map(f => f.name);
      if (!names.length) { this.scanDone = 'В этой папке нет картинок и видео.'; return; }
      await this.runScan(names);
    },
    async scanFiles(e) {
      const files = Array.from(e.target.files || []); e.target.value = '';
      if (!files.length) return;
      this.scanBusy = true; this.scanDone = '';
      try {
        const { matchFiles } = await import('../services/scanDownloads.js');
        const res = await matchFiles(files, BooruService.adapters || [], (d, n) => { this.scanNote = `Ищу… ${d} из ${n}`; });
        res.found.forEach(r => recordDownload(r.post));
        this.dl = loadDownloads().reverse().map(x => x.post);
        const byTags = res.found.filter(r => r.how === 'tags').length;
        this.scanDone = `Найдено: ${res.found.length} из ${files.length}${byTags ? ` (по тегам из названия: ${byTags}, это менее точно)` : ''}. Не найдено: ${res.missed.length}.`;
      } catch (err) { this.scanDone = 'Не удалось: ' + (err && err.message ? err.message : 'ошибка'); }
      this.scanBusy = false;
    },
    async loadLikes() {
      this.dl = loadDownloads().reverse().map(x => x.post);
      const likedInteractions = await StorageService.getInteractions('like');
      const allPosts = likedInteractions
        .filter(interaction => interaction.value > 0)
        .map(interaction => interaction.metadata.post);
      this.posts = await this.filterPostsBySettings(allPosts);
    },
    onPostClicked({ index }) {
      const post = this.shown[index];
      if (this.q.trim() || this.tab === 'dl') {
        const list = this.shown;
        setSearchSession({ posts: list, loadMore: async () => list });
        this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: index, postId: post?.id } });
        return;
      }
      this.$router.push({
        name: 'Viewer',
        params: { source: 'likes' },
        query: { start: index, postId: post?.id }
      });
    },
  },
};
</script> 