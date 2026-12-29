<!--
  Recommendation settings: tags the user likes or dislikes, added by hand.
  They nudge the ranking of the feed (liked tags up, disliked tags down) on
  top of what the app learns from likes and skips. They never hide a post.
-->
<template>
  <div class="h-screen overflow-y-auto pb-16 text-white">
    <div class="relative flex items-center justify-center p-4 pb-0">
      <router-link to="/profile" class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        <span class="text-sm">Back</span>
      </router-link>
      <h1 class="text-2xl font-bold">Рекомендации</h1>
    </div>

    <div class="max-w-2xl mx-auto p-4 space-y-4">
      <router-link to="/profile/analytics" class="flex items-center justify-between p-4 bf-card bf-row hover:brightness-110">
        <div>
          <div class="font-medium">Profile Analytics</div>
          <div class="text-xs text-gray-400">Что приложение узнало о ваших вкусах</div>
        </div>
        <span class="text-gray-500">›</span>
      </router-link>

      <router-link to="/profile/recommendations/for-you" class="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-pink-700 to-purple-700 hover:from-pink-600 hover:to-purple-600">
        <div>
          <div class="font-semibold">✨ Для вас</div>
          <div class="text-xs text-pink-100">Всё, что может понравиться. Здесь ваши теги и вкусы влияют сильнее, чем в ленте.</div>
        </div>
        <span class="text-pink-100">›</span>
      </router-link>

      <div class="bf-card p-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <div class="font-medium">Аналитика v2</div>
            <div class="text-xs text-gray-400 mt-1">{{ analyticsV2 ? 'На странице «Ваш вкус» есть расширенный разбор: рейтинги, источники, типы медиа, активность по дням, широта вкуса, идеи для поиска.' : 'Показывается только обычная аналитика.' }}</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="analyticsV2"
            class="relative shrink-0 w-12 h-7 rounded-full transition-colors"
            :class="analyticsV2 ? 'bg-pink-600' : 'bg-gray-600'"
            data-analytics-v2
            @click="setAnalyticsV2(!analyticsV2)"
          >
            <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform" :class="analyticsV2 ? 'translate-x-5' : ''"></span>
          </button>
        </div>
      </div>

      <div class="bf-card p-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <div class="font-medium">Рекомендации v2</div>
            <div class="text-xs text-gray-400 mt-1">{{ v2 ? 'Включена новая версия (v2).' : 'Включена прежняя версия (v1).' }}</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="v2"
            class="relative shrink-0 w-12 h-7 rounded-full transition-colors"
            :class="v2 ? 'bg-pink-600' : 'bg-gray-600'"
            @click="setV2(!v2)"
          >
            <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform" :class="v2 ? 'translate-x-5' : ''"></span>
          </button>
        </div>
        <ul class="text-xs text-gray-400 mt-3 space-y-1 list-disc pl-4">
          <li>запоминает художников и персонажей: долгий просмотр и лайки повышают их, быстрые пролистывания понижают;</li>
          <li>три быстрых пропуска подряд одного художника убирают его на несколько дней;</li>
          <li>чуть чаще показывает свежие и высоко оценённые арты.</li>
        </ul>
      </div>

      <div class="bf-card p-4 space-y-3" data-favorite-artists>
        <h2 class="text-lg font-medium text-pink-300">Любимые авторы</h2>
        <div class="flex items-center gap-2">
          <button class="px-3 py-1 rounded-lg bg-gray-800 text-sm" :disabled="newBusy" @click="checkNewNow">{{ newBusy ? 'Проверяю…' : '🔄 Проверить новые арты' }}</button>
          <span v-if="newMsg" class="text-xs text-gray-300">{{ newMsg }}</span>
        </div>
        <p class="text-xs text-gray-400">Арты этих художников поднимаются в ленте заметно выше и попадают на страницу «Для вас». Вводите имя так, как оно записано в теге (например kantoku).</p>
        <TagInput placeholder="Добавить автора…" category="artist" :exclude="artists" @submit="addArtist" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in shownArtists" :key="tag" class="px-3 py-1 rounded-full bg-pink-600/20 text-pink-200 text-sm" @click="removeArtist(tag)">{{ tag }} ✕</button>
          <button v-if="artists.length > PREVIEW" class="px-3 py-1 rounded-full bg-gray-800 text-gray-300 text-sm" @click="showAllArtists = !showAllArtists">{{ showAllArtists ? 'Свернуть' : 'Показать всех (' + artists.length + ')' }}</button>
          <span v-if="!artists.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
        <p v-if="similarArtists.length" class="text-xs text-gray-400">Похожие на них: {{ similarArtists.slice(0, 12).join(', ') }}. Включить «только любимые авторы и похожие» можно в настройках ленты (свайп вправо).</p>
      </div>

      <div class="bf-card p-4" data-danbooru-favorites>
        <div class="flex items-center justify-between gap-4">
          <div>
            <div class="font-medium">Любимые арты Danbooru</div>
            <div class="text-xs text-gray-400 mt-1">Берёт теги из ваших ❤ на Danbooru (до 100 последних) и учитывает их в рекомендациях. Обновляется раз в 12 часов.</div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="useFavorites"
            class="relative shrink-0 w-12 h-7 rounded-full transition-colors"
            :class="useFavorites ? 'bg-pink-600' : 'bg-gray-600'"
            @click="setUseFavorites(!useFavorites)"
          >
            <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform" :class="useFavorites ? 'translate-x-5' : ''"></span>
          </button>
        </div>
        <div v-if="useFavorites" class="mt-3 text-xs">
          <p v-if="favoritesStatus" :class="favoritesFailed ? 'text-red-300' : 'text-gray-300'">{{ favoritesStatus }}</p>
          <p v-if="favoriteTags.length" class="text-gray-400 mt-1">Найдено: {{ favoriteTags.slice(0, 15).join(', ') }}</p>
          <button type="button" class="mt-2 px-3 py-1.5 rounded bg-gray-700 text-white text-sm disabled:opacity-50" :disabled="favoritesBusy" @click="refreshFavorites">{{ favoritesBusy ? 'Загружаю…' : 'Обновить сейчас' }}</button>
        </div>
      </div>

      <FavoriteShareCard />

      <div class="bf-card p-4 space-y-3">
        <h2 class="text-lg font-medium text-purple-300">Подкрутка ленты</h2>
        <p class="text-xs text-gray-400">Против «пузыря фильтров»: сколько в ленте нового. В балансе 70% точно в ваш вкус, 20% соседние темы и новые авторы, 10% случайное свежее и популярное. Одного автора подряд больше двух раз не будет.</p>
        <div class="flex gap-2">
          <button v-for="m in noveltyModes" :key="m.id" class="flex-1 py-2 rounded-xl text-sm border" :class="novelty === m.id ? 'bg-purple-600 border-purple-400 text-white' : 'bg-gray-900 border-gray-700 text-gray-300'" @click="pickNovelty(m.id)">{{ m.label }}</button>
          <button class="flex-1 py-2 rounded-xl text-sm border" :class="novelty === 'custom' ? 'bg-purple-600 border-purple-400 text-white' : 'bg-gray-900 border-gray-700 text-gray-300'" @click="pickNovelty('custom')">Свои %</button>
        </div>
        <div class="space-y-2">
          <p class="text-sm">⭐ Закладки: быстрый поиск по тегу</p>
          <div class="flex gap-1">
            <input v-model="newBookmark" placeholder="тег, например pink_hair" class="flex-1 bg-gray-800 rounded px-2 py-1 text-sm" />
            <button class="px-2 py-1 rounded bg-purple-600 text-sm" :disabled="!newBookmark.trim()" @click="addBookmark">Добавить</button>
          </div>
          <div class="flex flex-wrap gap-1">
            <span v-for="(b, i) in bookmarks" :key="b" class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-800 text-xs">
              <button @click="openBookmark(b)">{{ b.replace(/_/g, ' ') }}</button>
              <button class="text-gray-400" @click="removeBookmark(i)">✕</button>
            </span>
          </div>
        </div>
        <button class="w-full py-2 rounded-xl text-sm border border-gray-700 text-gray-300" @click="resetFeedRules">Сбросить правила ленты (пороги score, закладки, сортировку)</button>
        <div class="text-sm bg-gray-900 rounded-xl p-3 space-y-1">
          <p class="font-medium text-purple-300">📊 Статистика</p>
          <p class="text-gray-300">Сохранено на телефон: сегодня {{ dlStats.today }}, за 7 дней {{ dlStats.week }}, всего {{ dlStats.total }}</p>
          <p class="text-gray-300">Правил score: {{ scoreRules.length }} · Сортировка по score: {{ scoreFirstOn ? 'включена' : 'выключена' }}</p>
        </div>
        <div class="space-y-2">
          <p class="text-sm">Минимальный score по автору, персонажу или тегу</p>
          <div class="flex gap-1 flex-wrap">
            <select v-model="newRule.kind" class="bg-gray-800 rounded px-2 py-1 text-sm"><option value="artist">Автор</option><option value="character">Персонаж</option><option value="general">Тег</option></select>
            <input v-model="newRule.name" placeholder="название" class="flex-1 min-w-[6rem] bg-gray-800 rounded px-2 py-1 text-sm" />
            <input v-model.number="newRule.min" type="number" min="0" class="w-20 bg-gray-800 rounded px-2 py-1 text-sm" />
            <button class="px-2 py-1 rounded bg-purple-600 text-sm" :disabled="!newRule.name" @click="addRule">Добавить</button>
          </div>
          <div v-for="(r, i) in scoreRules" :key="i" class="flex items-center gap-2 text-xs text-gray-300">
            <span class="flex-1 truncate">{{ r.kind === 'artist' ? 'Автор' : r.kind === 'character' ? 'Персонаж' : 'Тег' }}: {{ r.name }} — не ниже {{ r.min }}</span>
            <button class="px-2 py-0.5 rounded bg-gray-800" @click="removeRule(i)">✕</button>
          </div>
        </div>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" :checked="ttNoRingOn" @change="toggleTtNoRing($event.target.checked)" /> Без обводки кнопок в TikTok</label>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" :checked="ttLightOn" @change="toggleTtLight($event.target.checked)" /> Светлая тема в режиме TikTok</label>
        <div class="space-y-2 text-sm">
          <button class="px-3 py-1 rounded-lg bg-gray-800 text-sm" @click="showReport">📊 Отчёт за неделю</button>
          <div v-if="report" class="text-xs text-gray-300 space-y-1">
            <p>Лайков за 7 дней: {{ report.liked }}</p>
            <p v-if="report.artists.length">Авторы: {{ report.artists.map(a => a.name + ' ×' + a.n).join(', ') }}</p>
            <p v-if="report.tags.length">Теги: {{ report.tags.map(t => t.name + ' ×' + t.n).join(', ') }}</p>
          </div>
        </div>
        <div class="space-y-2 text-sm">
          <p>❤️‍🔥 Обожаю: добавляется только вручную. Такие арты идут первыми в каждой порции и не ограничиваются процентом.</p>
          <div class="flex gap-2">
            <select v-model="adoredKind" class="bg-gray-800 rounded px-2 py-1 text-xs"><option value="artists">Автор</option><option value="tags">Тег</option></select>
            <input v-model="adoredName" class="min-w-0 flex-1 bg-gray-800 rounded px-2 py-1 text-xs" placeholder="имя как в booru" @keyup.enter="addAdoredRow" />
            <button class="px-3 py-1 rounded bg-pink-700 text-xs" @click="addAdoredRow">＋</button>
          </div>
          <div v-for="name in adored.artists" :key="'aa' + name" class="flex items-center gap-2 text-xs text-gray-300">
            <span class="flex-1 truncate">Автор: {{ name.replace(/_/g, ' ') }}</span>
            <button class="px-2 py-0.5 rounded bg-gray-800 text-red-300" @click="removeAdoredRow('artists', name)">убрать</button>
          </div>
          <div v-for="name in adored.tags" :key="'at' + name" class="flex items-center gap-2 text-xs text-gray-300">
            <span class="flex-1 truncate">Тег: {{ name.replace(/_/g, ' ') }}</span>
            <button class="px-2 py-0.5 rounded bg-gray-800 text-red-300" @click="removeAdoredRow('tags', name)">убрать</button>
          </div>
        </div>
        <label class="block text-sm">Доля гифок в ленте: {{ gifShare >= 100 ? 'без ограничения' : gifShare + '%' }}
          <input v-model.number="gifShare" type="range" min="1" max="100" step="1" class="w-full" @change="saveGifShare(gifShare)" />
        </label>
        <div class="space-y-2 text-sm">
          <p>Правила по типу арта (тегов в арте)</p>
          <div v-for="k in MEDIA_RULE_KINDS" :key="k.id" class="flex items-center gap-2 text-xs text-gray-300">
            <span class="w-16">{{ k.label }}</span>
            <select :value="mediaRules[k.id] ? mediaRules[k.id].mode : 'off'" @change="setMediaRule(k.id, $event.target.value, mediaRules[k.id] ? mediaRules[k.id].n : 10)" class="bg-gray-800 rounded px-1 py-1">
              <option value="off">без правила</option>
              <option value="hide">не показывать</option>
              <option value="max">показывать, если тегов не больше</option>
            </select>
            <input v-if="mediaRules[k.id] && mediaRules[k.id].mode === 'max'" type="number" min="0" max="500" :value="mediaRules[k.id].n" @change="setMediaRule(k.id, 'max', Number($event.target.value))" class="w-16 bg-gray-800 rounded px-1 py-1" />
          </div>
        </div>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" :checked="scoreFirstOn" @change="toggleScoreFirst($event.target.checked)" /> Сначала арты с высоким score</label>
        <label class="block text-sm">Минимальный score арта: {{ scoreMin || 'выкл.' }}
          <input v-model.number="scoreMin" type="range" min="0" max="200" step="5" class="w-full" />
        </label>
        <div v-if="novelty === 'custom'" class="space-y-3 pt-1">
          <label class="block text-sm">Соседние темы и новые авторы: {{ custom.explore }}%
            <input v-model.number="custom.explore" type="range" min="0" max="60" class="w-full" @change="saveCustom" />
          </label>
          <label class="block text-sm">Случайное свежее и популярное: {{ custom.wildcard }}%
            <input v-model.number="custom.wildcard" type="range" min="0" max="60" class="w-full" @change="saveCustom" />
          </label>
          <p class="text-xs text-gray-400">Точно в ваш вкус: {{ Math.max(0, 100 - custom.explore - custom.wildcard) }}%</p>
        </div>
      </div>

      <label class="bf-card p-4 flex items-center justify-between gap-3 text-sm">
        <span>Пауза ленты<span class="block text-xs text-gray-400">Новые арты не подгружаются (экономия трафика). То, что уже загружено, остаётся</span></span>
        <input v-model="paused" type="checkbox" @change="savePaused" />
      </label>

              <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Меню причин при дизлайке<span class="block text-xs text-gray-400">После «Не то» появляется мини-меню: похоже на другое, не мой стиль или плохое качество.</span></span>
          <input type="checkbox" :checked="dislikeMenu" @change="toggleDislikeMenu($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Не сбрасывать ленту<span class="block text-xs text-gray-400">Открыли профиль или избранное и вернулись, а лента на том же месте.</span></span>
          <input type="checkbox" :checked="keepFeed" @change="toggleKeepFeed($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Разнообразие авторов<span class="block text-xs text-gray-400">Один автор не идёт в ленте подряд, если есть другие</span></span>
          <input type="checkbox" :checked="spread" @change="toggleSpread($event.target.checked)" />
        </label>
        <div class="bg-gray-800 rounded-xl p-3 space-y-2 text-sm">
          <label class="flex items-center justify-between gap-3"><span>Ночная тема<span class="block text-xs text-gray-400">Тема меняется по времени; выбранная вами тема не сбрасывается</span></span><input type="checkbox" :checked="sched.on" @change="sched.on = $event.target.checked; saveSched()" /></label>
          <div class="flex items-center gap-2 text-xs">
            <span>с</span><input v-model.number="sched.from" type="number" min="0" max="23" class="w-16 bg-black/30 rounded px-2 py-1" @change="saveSched" />
            <span>до</span><input v-model.number="sched.to" type="number" min="0" max="23" class="w-16 bg-black/30 rounded px-2 py-1" @change="saveSched" />
            <select v-model="sched.themeId" class="bg-black/30 rounded px-2 py-1 flex-1" @change="saveSched"><option v-for="id in themeIds" :key="id" :value="id">{{ id }}</option></select>
          </div>
        </div>
        <div class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Ограничения авторов<span class="block text-xs text-gray-400">{{ capsCount ? 'Сейчас ограничено авторов: ' + capsCount : 'Ограничений нет' }}</span></span>
          <button class="px-3 py-1 rounded-lg bg-gray-700 text-xs disabled:opacity-40" :disabled="!capsCount" @click="resetCaps">Сбросить</button>
        </div>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Подсказки при первом открытии экрана<span class="block text-xs text-gray-400">Одна короткая подсказка на каждый экран, только один раз.</span></span>
          <input type="checkbox" :checked="hintsOn" @change="toggleHints($event.target.checked)" />
        </label>
        <div class="bg-gray-800 rounded-xl p-3 text-sm">
          <div class="flex items-center justify-between mb-2"><span>Журнал причин дизлайков</span><button class="text-xs text-red-300" @click="clearDislikeLog">Очистить</button></div>
          <div v-if="!dislikeLog.length" class="text-xs text-gray-400">Пока пусто.</div>
          <div v-for="(e, i) in dislikeLog" :key="i" class="flex justify-between text-xs py-1 border-t border-gray-700"><span>Арт {{ e.id }}</span><span class="text-gray-300">{{ reasonLabel(e.reason) }}</span></div>
        </div>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Панель тегов справа<span class="block text-xs text-gray-400">Выключено: панель с авторами и персонажами открывается слева.</span></span>
          <input type="checkbox" :checked="tagsRight" @change="toggleTagsSide($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Сколько артов грузить при открытии<span class="block text-xs text-gray-400">Первая порция ленты при запуске приложения.</span></span>
          <select v-model.number="startCount" class="bg-gray-900 rounded-lg px-2 py-1" @change="saveStartCount(startCount)">
            <option v-for="n in START_COUNTS" :key="n" :value="n">{{ n }} артов</option>
          </select>
        </label>
<label class="bf-card p-4 flex items-center justify-between gap-3 text-sm">
        <span>Размер офлайн-кэша<span class="block text-xs text-gray-400">Сколько артов держать для работы без сети</span></span>
        <select v-model="cacheMax" class="bg-gray-800 rounded-lg px-2 py-1" @change="saveCacheMax">
          <option v-for="n in cacheLimits" :key="n" :value="n">{{ n }} артов</option>
        </select>
      </label>

      <div v-if="conflicts.length" class="bf-card p-4 space-y-2 text-sm">
        <div class="font-medium text-yellow-300">Противоречия: тег и в «нравится», и в «не нравится»</div>
        <div v-for="t in conflicts" :key="t" class="flex items-center gap-2">
          <span class="flex-1 truncate">{{ t }}</span>
          <button class="px-2 py-1 rounded-lg bg-green-700" @click="keepLiked(t)">Нравится</button>
          <button class="px-2 py-1 rounded-lg bg-red-700" @click="keepDisliked(t)">Не нравится</button>
        </div>
      </div>

      <label class="bf-card p-4 flex items-center justify-between gap-3 text-sm">
        <span>Скрывать почти одинаковые арты<span class="block text-xs text-gray-400">Репосты и «версии» одного арта (тот же автор, персонажи и почти те же теги) не идут подряд</span></span>
        <input v-model="nearDupes" type="checkbox" @change="saveNearDupes" />
      </label>

      <div class="bf-card p-4 space-y-3">
        <h2 class="text-lg font-medium text-green-400">Мне нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться в ленте чаще. Можно вставить сразу список: 1girl, black_thighhighs.</p>
        <TagInput placeholder="Добавить тег…" :exclude="liked" @submit="add('liked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in shownLiked" :key="tag" class="px-3 py-1 rounded-full bg-green-600/20 text-green-300 text-sm" @click="remove('liked', tag)">{{ tag }} ✕</button>
          <button v-if="liked.length > PREVIEW" class="px-3 py-1 rounded-full bg-gray-800 text-gray-300 text-sm" @click="showAllLiked = !showAllLiked">{{ showAllLiked ? 'Свернуть' : 'Показать всех (' + liked.length + ')' }}</button>
          <span v-if="!liked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>

      <div class="bf-card p-4 space-y-3">
        <h2 class="text-lg font-medium text-red-400">Мне не нравятся</h2>
        <p class="text-xs text-gray-400">Посты с этими тегами будут встречаться реже. Список тоже можно вставить целиком. Чтобы скрыть их совсем, используйте чёрный список.</p>
        <TagInput placeholder="Добавить тег…" :exclude="disliked" @submit="add('disliked', $event)" />
        <div class="flex flex-wrap gap-2">
          <button v-for="tag in shownDisliked" :key="tag" class="px-3 py-1 rounded-full bg-red-600/20 text-red-300 text-sm" @click="remove('disliked', tag)">{{ tag }} ✕</button>
          <button v-if="disliked.length > PREVIEW" class="px-3 py-1 rounded-full bg-gray-800 text-gray-300 text-sm" @click="showAllDisliked = !showAllDisliked">{{ showAllDisliked ? 'Свернуть' : 'Показать всех (' + disliked.length + ')' }}</button>
          <span v-if="!disliked.length" class="text-sm text-gray-500">Пока пусто</span>
        </div>
      </div>

      <TasteReportCard />
      <HideChildCard />
      <AiModeCard />
      <TagRulesCard />
      <ChangeLogCard @reverted="loadPrefs" />

      <TagOverridesCard />
    </div>
  </div>
</template>

<script>
import { loadThemeSchedule, saveThemeSchedule } from '../services/themeSchedule';
import { THEME_PRESETS } from '../services/ThemeService';
import { spreadOn, setSpread } from '../services/feedSpread';
import { loadAuthorCaps, clearAuthorCaps } from '../services/authorCaps.js';
import { hintsOn, setHintsOn } from '../services/firstHints.js';
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { nearDupesEnabled, setNearDupes } from '../services/nearDuplicates.js';
import FavoriteShareCard from '../components/FavoriteShareCard.vue';
import { isFeedPaused, setFeedPaused } from '../services/feedPause.js';
import { CACHE_LIMITS, cacheLimit, setCacheLimit } from '../services/offlineCache.js';
import { findConflicts } from '../services/tagConflicts.js';
import { NOVELTY_MODES, getNoveltyId, setNoveltyId, getCustom, setCustom } from '../services/feedNovelty.js';
import TagInput from '../components/TagInput.vue';
import { useSettingsStore } from '../stores/settings';
import { loadAdored, addAdored, removeAdored } from '../services/adored.js';
import { loadGifShare, saveGifShare } from '../services/scoreSort.js';
import { START_COUNTS, loadStartCount, saveStartCount } from '../services/startCount.js';
import { profileKey } from '../services/profileKey.js';
import { checkNewFromFavorites } from '../services/newFromFavs.js';
import { weeklyReport } from '../services/weeklyReport.js';
const PREVIEW = 6;
import { scoreFirst, setScoreFirst, loadScoreRules, saveScoreRules, loadMediaTagRules, saveMediaTagRules } from '../services/scoreSort.js';
const MEDIA_RULE_KINDS = [{ id: 'image', label: 'Арты' }, { id: 'gif', label: 'Гифки' }, { id: 'video', label: 'Видео' }];
import { loadDownloads } from '../services/downloadLog.js';
import { loadBookmarks, saveBookmarks } from '../services/tagBookmarks.js';
import { ttLight, setTtLight, ttNoRing, setTtNoRing } from '../services/ttTheme.js';
import { syncFavoriteTags } from '../services/favoriteTaste.js';
import TagOverridesCard from '../components/TagOverridesCard.vue';
import TasteReportCard from '../components/TasteReportCard.vue';
import HideChildCard from '../components/HideChildCard.vue';
import TagRulesCard from '../components/TagRulesCard.vue';
import AiModeCard from '../components/AiModeCard.vue';
import ChangeLogCard from '../components/ChangeLogCard.vue';

export default {
  name: 'RecommendationSettingsView',
  components: { FavoriteShareCard, TasteReportCard, HideChildCard, TagInput, TagOverridesCard, TagRulesCard, ChangeLogCard, AiModeCard },
  data() {
    // Score-first toggle (see scoreSort.js)
    const scoreFirstOn = scoreFirst();
    const ttLightOn = ttLight();
    const ttNoRingOn = ttNoRing();
    const scoreRules = loadScoreRules();
    const bookmarks = loadBookmarks();
    const now = Date.now(); const dl = loadDownloads() || []; const DAY = 86400000;
    const dlStats = { total: dl.length, today: dl.filter(d => now - d.at < DAY).length, week: dl.filter(d => now - d.at < 7 * DAY).length };
    return { sched: loadThemeSchedule(), themeIds: Object.keys(THEME_PRESETS), spread: spreadOn(), keepFeed: (() => { try { return localStorage.getItem(profileKey('booru-keep-feed')) !== 'off'; } catch { return true; } })(), capsCount: Object.keys(loadAuthorCaps()).length, showAllDisliked: false, hintsOn: hintsOn(), dislikeLog: (() => { try { return (JSON.parse(localStorage.getItem(profileKey('booru-dislike-reasons')) || '[]') || []).slice(-20).reverse(); } catch { return []; } })(), dislikeMenu: (() => { try { return localStorage.getItem(profileKey('booru-dislike-menu')) !== 'off'; } catch { return true; } })(), tagsRight: (() => { try { return localStorage.getItem(profileKey('booru-tags-side')) === 'right'; } catch { return false; } })(), newBusy: false, newMsg: '', report: null, START_COUNTS, startCount: loadStartCount(), saveStartCount, gifShare: loadGifShare(), saveGifShare, PREVIEW, showAllArtists: false, showAllLiked: false, adored: loadAdored(), adoredKind: 'artists', adoredName: '', MEDIA_RULE_KINDS, mediaRules: loadMediaTagRules(), bookmarks, newBookmark: '', dlStats, scoreRules, newRule: { kind: 'artist', name: '', min: 10 }, ttNoRingOn, ttLightOn, scoreFirstOn, paused: isFeedPaused(), cacheMax: cacheLimit(), cacheLimits: CACHE_LIMITS, nearDupes: nearDupesEnabled(), custom: getCustom(), all: false, CAP: 150, noveltyModes: NOVELTY_MODES, novelty: getNoveltyId(), liked: [], disliked: [], boosted: [], artists: [], similarArtists: [], useFavorites: false, favoriteTags: [], favoritesStatus: '', favoritesFailed: false, favoritesBusy: false, v2: true, analyticsV2: true };
  },
  computed: {
    scoreMin: {
      get() { return useSettingsStore().minScore || 0; },
      set(v) { const st = useSettingsStore(); st.minScore = Number(v) || 0; st.saveSettings(); },
    },
    conflicts() { return findConflicts(this.liked, this.disliked); },
    shownLiked() { return this.showAllLiked ? this.liked : this.liked.slice(0, PREVIEW); },
    shownArtists() { return this.showAllArtists ? this.artists : this.artists.slice(0, PREVIEW); },
    shownDisliked() { return this.showAllDisliked ? this.disliked : this.disliked.slice(0, PREVIEW); },
  },
  mounted() { return this.loadPrefs(); },
  methods: {
    savePaused() { setFeedPaused(this.paused); },
    saveCacheMax() { setCacheLimit(Number(this.cacheMax)); },
    keepLiked(tag) { this.disliked = this.disliked.filter(t => t !== tag); this.persist(); },
    keepDisliked(tag) { this.liked = this.liked.filter(t => t !== tag); this.boosted = this.boosted.filter(t => t !== tag); this.persist(); },
    saveNearDupes() { setNearDupes(this.nearDupes); },
    resetFeedRules() {
      if (!window.confirm('Сбросить пороги score по авторам/тегам, закладки и сортировку по score? Остальные настройки не изменятся.')) return;
      saveScoreRules([]); setScoreFirst(false); saveBookmarks([]);
      this.scoreRules = []; this.bookmarks = []; this.scoreFirstOn = false;
    },
    addBookmark() { const t = this.newBookmark.trim().toLowerCase().replace(/\s+/g, '_'); if (!t || this.bookmarks.includes(t)) return; this.bookmarks = [...this.bookmarks, t]; saveBookmarks(this.bookmarks); this.newBookmark = ''; },
    removeBookmark(i) { this.bookmarks = this.bookmarks.filter((_, k) => k !== i); saveBookmarks(this.bookmarks); },
    openBookmark(tag) { this.$router.push({ name: 'Browse', query: { tags: tag, title: tag.replace(/_/g, ' '), dan: '1', tabs: '1' } }); },
    reasonLabel(id) { return { 'other-style': 'Похоже на другое', 'not-my-style': 'Не мой стиль', 'bad-quality': 'Плохое качество' }[id] || id; },
    clearDislikeLog() { try { localStorage.removeItem(profileKey('booru-dislike-reasons')); } catch { /* ignore */ } this.dislikeLog = []; },
    resetCaps() { if (!window.confirm('Снять все ограничения авторов?')) return; clearAuthorCaps(); this.capsCount = 0; },
    saveSched() { saveThemeSchedule({ ...this.sched }); },
    toggleSpread(on) { setSpread(on); this.spread = !!on; },
    toggleKeepFeed(on) {
      try { localStorage.setItem(profileKey('booru-keep-feed'), on ? 'on' : 'off'); } catch { /* ignore */ }
      this.keepFeed = !!on;
      window.dispatchEvent(new CustomEvent('booru-keep-feed-changed', { detail: !!on }));
    },
    toggleHints(on) { setHintsOn(!!on); this.hintsOn = !!on; },
    toggleDislikeMenu(on) { try { localStorage.setItem(profileKey('booru-dislike-menu'), on ? 'on' : 'off'); } catch { /* ignore */ } this.dislikeMenu = !!on; },
    toggleTagsSide(on) { try { localStorage.setItem(profileKey('booru-tags-side'), on ? 'right' : 'left'); } catch { /* ignore */ } this.tagsRight = !!on; },
    async checkNewNow() {
      this.newBusy = true; this.newMsg = '';
      try { const n = await checkNewFromFavorites(true); this.newMsg = n ? `Новых артов: ${n}` : 'Новых артов нет'; } catch { this.newMsg = 'Не удалось проверить'; }
      this.newBusy = false;
    },
    async showReport() { this.report = await weeklyReport(); },
    addAdoredRow() { if (!String(this.adoredName).trim()) return; this.adored = addAdored(this.adoredKind, this.adoredName); this.adoredName = ''; },
    removeAdoredRow(kind, name) { this.adored = removeAdored(kind, name); },
    setMediaRule(kind, mode, n) {
      const next = { ...this.mediaRules };
      if (mode === 'off') delete next[kind]; else next[kind] = { mode, n: Math.max(0, Math.floor(Number(n) || 0)) };
      this.mediaRules = next; saveMediaTagRules(next);
    },
    addRule() { const r = { kind: this.newRule.kind, name: String(this.newRule.name).trim(), min: Number(this.newRule.min) || 0 }; if (!r.name) return; this.scoreRules = [...this.scoreRules, r]; saveScoreRules(this.scoreRules); this.newRule.name = ''; },
    removeRule(i) { this.scoreRules = this.scoreRules.filter((_, k) => k !== i); saveScoreRules(this.scoreRules); },
    toggleTtNoRing(on) { setTtNoRing(on); this.ttNoRingOn = on; },
    toggleTtLight(on) { setTtLight(on); this.ttLightOn = on; },
    toggleScoreFirst(on) { setScoreFirst(on); this.scoreFirstOn = on; },
    saveCustom() { setCustom(this.custom.explore, this.custom.wildcard); },
    pickNovelty(id) { this.novelty = id; setNoveltyId(id); },
    async loadPrefs() {
      const preferences = await StorageService.getPreferences();
    this.liked = Array.isArray(preferences.likedTags) ? preferences.likedTags : [];
    this.disliked = Array.isArray(preferences.dislikedTags) ? preferences.dislikedTags : [];
    this.boosted = Array.isArray(preferences.boostedTags) ? preferences.boostedTags : [];
    this.v2 = preferences.rankingVersion !== 'v1';
    this.analyticsV2 = preferences.analyticsV2 !== false;
    this.artists = Array.isArray(preferences.favoriteArtists) ? preferences.favoriteArtists : [];
    this.similarArtists = Array.isArray(preferences.similarArtists) ? preferences.similarArtists : [];
    this.useFavorites = !!preferences.useDanbooruFavorites;
    this.favoriteTags = Array.isArray(preferences.favoriteTasteTags) ? preferences.favoriteTasteTags : [];
    },
    add(which, tag) {
      const other = which === 'liked' ? 'disliked' : 'liked';
      // A tag is liked or disliked, not both
      this[other] = this[other].filter(t => t !== tag);
      if (!this[which].includes(tag)) this[which] = [...this[which], tag];
      this.save();
    },
    remove(which, tag) {
      this[which] = this[which].filter(t => t !== tag);
      this.save();
    },
    addArtist(tag) {
      const name = String(tag || '').trim();
      if (!name || this.artists.includes(name)) return;
      this.artists = [...this.artists, name];
      this.saveArtists();
    },
    removeArtist(tag) {
      this.artists = this.artists.filter(t => t !== tag);
      this.saveArtists();
    },
    async saveArtists() {
      await StorageService.storePreferences({ favoriteArtists: this.artists });
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
    async setUseFavorites(on) {
      this.useFavorites = on;
      await StorageService.storePreferences({ useDanbooruFavorites: on });
      if (on) await this.refreshFavorites();
      else RecommendationSystem.updateUserProfile().catch(() => {});
    },
    async refreshFavorites() {
      this.favoritesBusy = true;
      this.favoritesStatus = '';
      try {
        const result = await syncFavoriteTags({ force: true });
        this.favoritesFailed = !result.ok;
        if (result.ok) {
          this.favoriteTags = result.tags || [];
          this.favoritesStatus = `Готово: просмотрено ${result.count} любимых артов.`;
          RecommendationSystem.updateUserProfile().catch(() => {});
        } else {
          this.favoritesStatus = result.reason || 'Не получилось.';
        }
      } catch (error) {
        this.favoritesFailed = true;
        this.favoritesStatus = String((error && error.message) || error);
      } finally {
        this.favoritesBusy = false;
      }
    },
    async setAnalyticsV2(on) {
      this.analyticsV2 = on;
      await StorageService.storePreferences({ analyticsV2: on });
    },
    async setV2(on) {
      this.v2 = on;
      await StorageService.storePreferences({ rankingVersion: on ? 'v2' : 'v1' });
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
    save() {
      // A pasted list adds several tags in a row: save once afterwards
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.persist(), 0);
    },
    async persist() {
      await StorageService.storePreferences({ likedTags: this.liked, dislikedTags: this.disliked, boostedTags: this.boosted.filter(t => this.liked.includes(t)) });
      // The feed rebuilds its profile only on change; apply now
      RecommendationSystem.updateUserProfile().catch(() => {});
    },
  },
};
</script>
