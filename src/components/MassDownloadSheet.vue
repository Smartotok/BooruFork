<!-- Mass download: collects everything that matches the tags and saves it to the gallery -->
<template>
  <div class="fixed inset-0 z-50 bg-black/60 flex items-end" @click.self="$emit('close')">
    <div class="w-full max-h-[92vh] overflow-y-auto rounded-t-3xl bg-gray-900 text-white p-5 space-y-5">
      <div class="mx-auto w-12 h-1.5 rounded-full bg-gray-600"></div>

      <section>
        <div class="flex flex-wrap items-center gap-2">
          <button v-for="t in job.tags" :key="t" class="px-3 py-1 rounded-full bg-pink-600/20 text-pink-300 text-sm" @click="job.tags = job.tags.filter(x => x !== t)">{{ t }} ✕</button>
          <button class="w-10 h-10 rounded-full bg-gray-800 text-2xl leading-none" @click="adding = adding === 'tags' ? '' : 'tags'">＋</button>
        </div>
        <TagInput v-if="adding === 'tags'" class="mt-2" placeholder="Тег, например hatsune_miku" button-label="Добавить" @submit="t => addTo('tags', t)" />
      </section>

      <section>
        <h3 class="text-xs font-bold tracking-wider text-gray-400 mb-2">СОХРАНИТЬ В</h3>
        <div class="bg-gray-800 rounded-2xl p-3 text-sm">
          <div class="text-gray-400 text-xs mb-1">Галерея → Pictures/Boorufork (видео: Movies/Boorufork)</div>
          <input v-model="job.name" maxlength="30" placeholder="Название для файлов (необязательно)" class="w-full bg-gray-900 rounded-lg px-3 py-2" />
          <div class="text-gray-500 text-xs mt-1">Название станет началом имени каждого файла.</div>
        </div>
      </section>

      <section>
        <h3 class="text-xs font-bold tracking-wider text-gray-400 mb-2">ИСКЛЮЧЁННЫЕ ТЕГИ</h3>
        <div class="bg-gray-800 rounded-2xl p-3">
          <p v-if="!job.exclude.length" class="text-xs text-gray-500 mb-2">Укажите теги, которые необходимо исключить из текущей загрузки</p>
          <div class="flex flex-wrap items-center gap-2">
            <button v-for="t in job.exclude" :key="t" class="px-3 py-1 rounded-full bg-red-600/20 text-red-300 text-sm" @click="job.exclude = job.exclude.filter(x => x !== t)">{{ t }} ✕</button>
            <button class="w-10 h-10 rounded-full bg-gray-900 text-2xl leading-none" @click="adding = adding === 'exclude' ? '' : 'exclude'">＋</button>
          </div>
          <TagInput v-if="adding === 'exclude'" class="mt-2" placeholder="Тег для исключения" button-label="Добавить" @submit="t => addTo('exclude', t)" />
        </div>
      </section>

      <section>
        <h3 class="text-xs font-bold tracking-wider text-gray-400 mb-2">ДРУГИЕ ПАРАМЕТРЫ</h3>
        <div class="bg-gray-800 rounded-2xl divide-y divide-gray-700 text-sm">
          <div class="flex items-center justify-between p-3">
            <span>Пропускать существующие файлы</span>
            <button class="relative inline-flex h-6 w-11 items-center rounded-full" :class="job.skipExisting ? 'bg-indigo-500' : 'bg-gray-600'" @click="job.skipExisting = !job.skipExisting">
              <span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform" :class="job.skipExisting ? 'translate-x-6' : 'translate-x-1'"></span>
            </button>
          </div>
          <div class="flex items-center justify-between p-3 gap-3">
            <span>Качество загружаемых изображений</span>
            <select v-model="job.quality" class="bg-gray-900 rounded-lg px-2 py-1"><option value="original">Оригинал</option><option value="sample">Сэмпл (меньше)</option></select>
          </div>
          <div class="flex items-center justify-between p-3 gap-3">
            <span>Сохранять метаданные<br><span class="text-xs text-gray-500">Теги рядом с файлом (.txt)</span></span>
            <select v-model="job.meta" class="bg-gray-900 rounded-lg px-2 py-1"><option value="none">Нет</option><option value="txt">Теги в .txt</option></select>
          </div>
          <div class="flex items-center justify-between p-3 gap-3">
            <span>Сколько артов</span>
            <select v-model.number="job.limit" class="bg-gray-900 rounded-lg px-2 py-1"><option v-for="n in limits" :key="n" :value="n">{{ n }}</option></select>
          </div>
        </div>
      </section>

      <p v-if="status" class="text-sm text-gray-300">{{ status }}</p>

      <section v-if="jobs.length">
        <h3 class="text-xs font-bold tracking-wider text-gray-400 mb-2">СПИСОК ЗАГРУЗОК</h3>
        <div v-for="(j, i) in jobs" :key="i" class="flex items-center justify-between bg-gray-800 rounded-xl px-3 py-2 mb-1 text-sm gap-2">
          <span class="truncate">{{ title(j) }} · {{ j.limit }}</span>
          <span class="shrink-0 flex gap-2"><button class="px-2 py-1 rounded bg-blue-700" :disabled="busy" @click="run(j)">⬇</button><button class="px-2 py-1 rounded bg-gray-700" @click="removeJob(i)">✕</button></span>
        </div>
        <button class="w-full py-2 rounded-xl bg-gray-700 text-sm mt-1" :disabled="busy" @click="runAll">Скачать весь список</button>
      </section>

      <div class="flex gap-3 sticky bottom-0 bg-gray-900 pt-2">
        <button class="flex-1 py-3 rounded-2xl border border-gray-600" :disabled="busy" @click="queue">Добавить в список</button>
        <button v-if="!busy" class="flex-[1.4] py-3 rounded-2xl bg-blue-600 font-semibold disabled:opacity-40" :disabled="!job.tags.length" @click="run(job)">Скачать</button>
        <button v-else class="flex-[1.4] py-3 rounded-2xl bg-red-700 font-semibold" @click="stop = true">Стоп</button>
      </div>
    </div>
  </div>
</template>

<script>
import TagInput from './TagInput.vue';
import BooruService from '../services/BooruService';
import { runQueue } from '../services/massDownload.js';
import { downloadPost } from '../services/downloadPost.js';
import { saveBinaryNative } from '../services/nativeFiles.js';
import { LIMITS, cleanTag, jobQuery, selectForJob, withQuality, loadDone, addDone, postDoneKey, loadJobs, saveJobs, jobTitle } from '../services/massJob.js';

const txtBase64 = text => btoa(unescape(encodeURIComponent(text)));

export default {
  name: 'MassDownloadSheet',
  components: { TagInput },
  props: { tags: { type: Array, default: () => [] } },
  emits: ['close'],
  data() {
    return { job: { tags: [...this.tags], exclude: [], name: '', skipExisting: true, quality: 'original', meta: 'none', limit: 100 }, adding: '', limits: LIMITS, jobs: loadJobs(), busy: false, stop: false, status: '' };
  },
  methods: {
    title: jobTitle,
    addTo(field, tag) { const t = cleanTag(tag); if (t && !this.job[field].includes(t)) this.job[field] = [...this.job[field], t]; },
    queue() {
      if (!this.job.tags.length) { this.status = 'Сначала добавьте хотя бы один тег (кнопка ＋ вверху).'; return; }
      this.jobs = [...this.jobs, JSON.parse(JSON.stringify(this.job))]; saveJobs(this.jobs);
      this.status = 'Добавлено в список.';
    },
    removeJob(i) { this.jobs = this.jobs.filter((_, k) => k !== i); saveJobs(this.jobs); },
    async runAll() { for (const j of [...this.jobs]) { if (this.stop) break; await this.run(j); } },
    async run(job) {
      if (this.busy) return;
      this.busy = true; this.stop = false; this.status = 'Ищу арты…';
      const done = loadDone(); const seen = new Set(); const picked = [];
      try {
        const { server } = jobQuery(job);
        for (let page = 1; picked.length < job.limit && !this.stop && page <= 60; page++) {
          const batch = await BooruService.getPosts({ tags: server.join(' '), page, limit: 40, skipSort: true });
          if (!batch || !batch.length) break;
          const fresh = selectForJob(batch, job, done, seen);
          fresh.forEach(p => { seen.add(postDoneKey(p)); picked.push(p); });
          this.status = `Найдено: ${Math.min(picked.length, job.limit)} из ${job.limit}…`;
        }
      } catch (e) { this.status = 'Не удалось получить список: ' + (e && e.message ? e.message : e); this.busy = false; return; }
      const list = picked.slice(0, job.limit);
      if (!list.length) { this.status = 'Новых артов не нашлось.'; this.busy = false; return; }
      const prefix = (job.name || '').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 30);
      const r = await runQueue(list, async post => {
        const res = await downloadPost(withQuality(post, job.quality), { prefix });
        if (res && res.ok) {
          addDone([postDoneKey(post)]);
          if (job.meta === 'txt') {
            const base = `${prefix ? prefix + '_' : ''}${String(post.source || 'booru').replace(/^https?:\/\/(www\.)?/, '').split('.')[0]}_${post.id}.txt`;
            saveBinaryNative(base, 'text/plain', txtBase64(String(post.tag_string || '')));
          }
        }
        return res;
      }, { onProgress: p => { this.status = `Скачано: ${p.done + p.failed} из ${p.total}${p.failed ? `, не удалось: ${p.failed}` : ''}`; }, shouldStop: () => this.stop });
      this.status = `Готово. Сохранено: ${r.done}${r.failed ? `, не удалось: ${r.failed}` : ''}${this.stop ? ' (остановлено)' : ''}`;
      this.busy = false;
    },
  },
};
</script>
