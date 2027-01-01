<template>
  <div class="p-4 text-white pb-24 h-full overflow-y-auto">
    <div class="max-w-xl mx-auto space-y-4">
      <div class="flex items-center gap-2">
        <button class="p-2 -ml-2 text-gray-300" @click="$router.back()">‹</button>
        <h1 class="text-xl font-bold">🤖 ИИ</h1>
        <button class="ml-auto px-3 py-1 rounded-lg bg-pink-700 text-sm" @click="$router.push('/profile/ai/chat')">💬 Полный чат (РП)</button>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button v-for="c in cards" :key="c.id" class="bf-card p-3 text-left rounded-2xl active:scale-95 transition" @click="open(c)">
          <div class="text-2xl">{{ c.icon }}</div>
          <div class="font-medium text-sm mt-1">{{ c.title }}</div>
          <div class="text-[11px] text-gray-400">{{ c.sub }}</div>
        </button>
      </div>

      <section class="bf-card p-4 rounded-2xl space-y-3">
        <div class="font-medium">⚙️ Настройки ИИ</div>
        <div>
          <div class="text-xs text-gray-400 mb-1">Наборы (пресеты)</div>
          <div class="flex flex-wrap gap-2">
            <span v-for="(p, name) in presets" :key="name" class="inline-flex items-center rounded-full bg-gray-800 text-sm">
              <button class="px-3 py-1" @click="usePreset(name)">{{ name }}</button>
              <button v-if="!isBuiltin(name)" class="pr-2 text-red-400" @click="dropPreset(name)">✕</button>
            </span>
          </div>
          <div class="flex gap-2 mt-2">
            <input v-model="presetName" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Сохранить текущее как…" />
            <button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="makePreset">Сохранить</button>
          </div>
          <p v-if="presetNote" class="text-xs text-green-300 mt-1">{{ presetNote }}</p>
        </div>
        <div>
          <div class="text-xs text-gray-400 mb-1">Что показывать в чате (снимите галочку, чтобы убрать)</div>
          <label v-for="it in uiItems" :key="it.id" class="flex items-center gap-2 py-1 text-sm">
            <input type="checkbox" :checked="!ui.hidden.includes(it.id)" @change="toggleItem(it.id)" /> {{ it.label }}
          </label>
        </div>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span><b>Показывать арты из чёрного списка</b><span class="block text-xs text-gray-400">ИИ может присылать арты с заблокированными тегами. Рейтинги всё равно учитываются. По умолчанию выключено.</span></span>
          <input type="checkbox" :checked="showBlocked" @change="toggleShowBlocked($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span><b>Менять ИИ по очереди</b><span class="block text-xs text-gray-400">Каждый запрос начинается со следующего подключения: 1, 2, 3, снова 1. Если подключение не отвечает, берётся следующее.</span></span>
          <input type="checkbox" :checked="rotateOn" @change="toggleRotate($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span><b>Искать арт в интернете (РП)</b><span class="block text-xs text-gray-400">ИИ сравнивает теги из интернета с тегами Danbooru и выбирает лучшее. Работает через OpenRouter и модели DeepSeek (через их поиск), тратит больше токенов. Выключено по умолчанию.</span></span>
          <input type="checkbox" :checked="webOn" @change="toggleWeb($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span><b>Вместо подсказок показывать варианты ответа</b><span class="block text-xs text-gray-400">Подсказки-рекомендации во время ответа ИИ не показываются. Варианты ответа ИИ остаются.</span></span>
          <input type="checkbox" :checked="replaceHints" @change="toggleReplaceHints($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span><b>Печатать ответ по буквам</b><span class="block text-xs text-gray-400">Выключите, если ответ «останавливается» посреди слова.</span></span>
          <input type="checkbox" :checked="typingOn" @change="toggleTyping($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Тихий режим<span class="block text-xs text-gray-400">ИИ не задаёт вопросов сам (например, «что не понравилось» после дизлайка).</span></span>
          <input type="checkbox" :checked="quietOn" @change="toggleQuiet($event.target.checked)" />
        </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3">
          <span>Короткие ответы<span class="block text-xs text-gray-400">1–2 фразы в обычном чате, экономит лимит и время</span></span>
          <input type="checkbox" :checked="shortOn" @change="toggleShort($event.target.checked)" />
        </label>
        <div>
          <div class="text-xs text-gray-400 mb-1">Сохранённые разговоры</div>
          <button class="mb-2 px-3 py-1.5 rounded-lg bg-gray-800 text-sm" @click="archiveNew">💾 Сохранить текущий и начать новый</button>
          <p v-if="!archive.length" class="text-xs text-gray-500">Пока пусто. Здесь появятся разговоры, которые вы сохранили.</p>
          <div v-for="a in archive" :key="a.id" class="flex items-center gap-2 text-sm bg-gray-800 rounded-lg px-3 py-2 mb-1">
            <span class="flex-1 min-w-0 truncate">{{ a.title }}</span>
            <span class="text-[11px] text-gray-400 shrink-0">{{ new Date(a.at).toLocaleDateString('ru-RU') }}</span>
            <button class="px-2 py-1 rounded bg-indigo-800 text-xs" @click="openSaved(a.id)">Открыть</button>
            <button class="px-2 py-1 rounded bg-red-900 text-xs" @click="removeSaved(a.id)">✕</button>
          </div>
        </div>
        <label class="flex items-center justify-between text-sm">
          <span>Память чата (сообщений)</span>
          <select v-model.number="ui.memory" class="bg-black/30 rounded-lg px-2 py-1" @change="saveUiNow"><option v-for="n in memoryChoices" :key="n" :value="n">{{ n }}</option></select>
        </label>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-3">
        <button class="w-full flex items-center justify-between font-medium" @click="rpCollapsed = !rpCollapsed">🎭 Ролевая игра (РП) <span class="text-gray-400">{{ rpCollapsed ? '▸' : '▾' }}</span></button>
        <div v-show="!rpCollapsed" class="space-y-3">
          <label class="flex items-center justify-between gap-3 text-sm bg-amber-900/30 rounded-xl p-3">
            <span><b>Режим РП</b><span class="block text-xs text-gray-400">ИИ только играет роль: без настроек приложения, тегов и действий, все лишние кнопки скрыты</span></span>
            <input type="checkbox" :checked="ui.rpOnly" @change="ui.rpOnly = !ui.rpOnly; saveUiNow()" />
          </label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3"><span>Привязанность по умолчанию<span class="block text-xs text-gray-400">{{ rel }}/100 — ИИ сдвигает её сам по ходу игры</span></span><input v-model.number="rel" type="range" min="0" max="100" class="w-32" @change="saveRelNow" /></label>
        <label class="flex items-center justify-between gap-3 text-sm bg-gray-800 rounded-xl p-3"><span>Длина ответа по умолчанию</span><select :value="rpLen" class="bg-black/30 rounded-lg px-2 py-1" @change="setLenNow($event.target.value)"><option v-for="l in rpLens" :key="l.id" :value="l.id">{{ l.label }}</option></select></label>
        <div><div class="text-xs text-gray-400 mb-1">Стартовые сценарии (свои можно удалить)</div><div v-for="s in scenList" :key="s.id" class="flex items-center gap-2 text-sm bg-gray-800 rounded-lg px-3 py-2 mb-1"><span class="flex-1"><b>{{ s.title }}</b><span v-if="s.desc" class="text-gray-400"> — {{ s.desc }}</span></span><button v-if="!s.id.startsWith('b-')" class="text-red-400 px-1" @click="dropScenario(s)">✕</button></div><p class="text-[11px] text-gray-500">Попросите ИИ «создай сценарий …», и он добавит новый.</p></div>
        <div class="space-y-2">
          <label class="flex items-center justify-between text-sm"><span>Влияние ИИ на сюжет</span><select v-model.number="rpPrefs.influence" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option :value="1">мало (ведёте вы)</option><option :value="2">немного</option><option :value="3">вместе</option><option :value="4">большую часть</option><option :value="5">почти весь сюжет</option></select></label>
          <label class="flex items-center justify-between text-sm"><span>Жанр истории</span><select v-model="rpPrefs.genre" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option v-for="g in genres" :key="g" :value="g">{{ g || 'без жанра' }}</option></select></label>
          <label class="flex items-center justify-between text-sm"><span>Тон ответов: {{ tones[rpPrefs.tone - 1] }}</span><input v-model.number="rpPrefs.tone" type="range" min="1" max="5" class="w-32" @change="savePrefsNow" /></label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.magic" type="checkbox" @change="savePrefsNow" /> Вкладка «Магия» в книге и её учёт ИИ</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.ext.letters" type="checkbox" @change="savePrefsNow" /> Письма и записки: предметы и подсказки в инвентарь</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.ext.move" type="checkbox" @change="savePrefsNow" /> Переезд в другой город меняет задания</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.ext.tick" type="checkbox" @change="savePrefsNow" /> Кнопка «⏳ Мир живёт»: ход мира без участия персонажа</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.ext.hints" type="checkbox" @change="savePrefsNow" /> Подсказки новичку при первом использовании механик</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.ext.shared" type="checkbox" @change="savePrefsNow" /> Общие мир и погода для всех персонажей в составе</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.endings" type="checkbox" @change="savePrefsNow" /> Предлагать концовки, когда сцена подходит к развязке</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="rpPrefs.dialogOnly" type="checkbox" @change="savePrefsNow" /> Только реплики, без описаний обстановки</label>
          <div class="rounded-xl bg-gray-800 overflow-hidden">
            <button class="w-full flex items-center justify-between px-3 py-2 text-xs uppercase tracking-wide text-gray-400" @click="btnOpen = !btnOpen"><span>Кнопки в чате РП</span><span>{{ btnOpen ? '▾' : '▸' }}</span></button>
            <div v-if="btnOpen" class="px-3 pb-2 space-y-1">
              <label v-for="g in btnGroups" :key="g.id" class="flex items-center justify-between gap-3 py-1 text-sm">
                <span>{{ g.label }}</span>
                <input type="checkbox" class="rp-switch" :checked="!rpHidden.includes(g.id)" @change="toggleGroup(g.id, $event.target.checked)" />
              </label>
            </div>
          </div>
          <label class="flex items-center justify-between gap-2 text-sm"><span>Подбор арта по сцене</span><select v-model.number="rpPrefs.artEvery" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option :value="0">никогда сам</option><option :value="1">каждый ход</option><option :value="3">каждые 3 хода</option><option :value="5">каждые 5 ходов</option></select></label>
          <div><div class="text-xs text-gray-400 mb-1">Словарь имён и мест (ИИ дописывает сам, можно править)</div><textarea v-model="dict" rows="4" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Ханна — подруга героя
Таверна «Серый кот» — место встреч" @change="saveDictNow"></textarea></div>
          <div class="grid grid-cols-1 gap-2 text-sm">
            <label class="flex items-center justify-between gap-2"><span>Имя пользователя (ИИ обращается по нему)</span><input v-model="rpPrefs.userName" maxlength="40" class="w-40 bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow" /></label>
            <label class="flex items-center justify-between gap-2"><span>Рассказчик</span><select v-model="rpPrefs.pov" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option value="">как получится</option><option value="first">от первого лица</option><option value="third">от третьего лица</option></select></label>
            <label class="flex items-center gap-2"><input v-model="rpPrefs.thoughts" type="checkbox" @change="savePrefsNow" /> Мысли персонажа в скобках</label>
            <label class="flex items-center justify-between gap-2"><span>Тишина: ответить, если молчу (мин)</span><select v-model.number="rpPrefs.idleMin" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option :value="0">выкл</option><option :value="5">5</option><option :value="15">15</option><option :value="30">30</option><option :value="60">60</option></select></label>
            <label class="flex items-center justify-between gap-2"><span>Проверять карточку (раз в ч)</span><select v-model.number="rpPrefs.checkEveryH" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option :value="0">выкл</option><option :value="1">1</option><option :value="6">6</option><option :value="24">24</option></select></label>
            <div><div class="text-xs text-gray-400 mb-1">Что вести ИИ: параметры и направление истории (например «веди здоровье и деньги», «сюжет к побегу»)</div><textarea v-model="rpPrefs.guide" rows="2" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Что отслеживать и куда вести" @change="savePrefsNow"></textarea></div>
            <div><div class="text-xs text-gray-400 mb-1">Состав сцены: персонажи, которых ИИ тоже играет</div><div v-for="(c, ci) in rpPrefs.cast" :key="'cast' + ci" class="flex gap-2 mb-2 items-start"><textarea :value="c" rows="2" class="flex-1 min-w-0 w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Зайна: торговка, говорит коротко" @change="castSet(ci, $event.target.value)"></textarea><button class="px-2 rounded-lg bg-red-900" @click="castDel(ci)">✕</button></div><button class="px-3 py-1 rounded-lg bg-gray-800 text-sm" :disabled="rpPrefs.cast.length >= 20" @click="castAdd">+ Добавить персонажа</button></div>
            <div><div class="text-xs text-gray-400 mb-1">Второй персонаж в сцене (ИИ играет и его)</div><textarea v-model="rpPrefs.partner" rows="2" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Имя и характер второго персонажа" @change="savePrefsNow"></textarea></div>
            <div><div class="text-xs text-gray-400 mb-1">Заметки автора (ИИ их видит)</div><textarea v-model="rpPrefs.authorNote" rows="2" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Например: в конце главы будет дождь, Ханна скрывает письмо" @change="savePrefsNow"></textarea></div>
          </div>
          <div><div class="text-xs text-gray-400 mb-1">Чего не касаться в сцене</div><input v-model="rpPrefs.taboo" maxlength="200" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Например: без крови, без упоминания родителей" @change="savePrefsNow" /></div>
          <label class="flex items-center justify-between text-sm"><span>Стиль речи персонажа</span><select v-model="rpPrefs.speech" class="bg-black/30 rounded-lg px-2 py-1" @change="savePrefsNow"><option v-for="s in speeches" :key="s.id" :value="s.id">{{ s.label }}</option></select></label>
          <div><div class="text-xs text-gray-400 mb-1">Места (кнопки 📍 в чате)</div>
            <div class="flex flex-wrap gap-2"><span v-for="(l, li) in rpPrefs.locations" :key="li" class="inline-flex items-center rounded-full bg-gray-800 text-sm"><span class="px-3 py-1">{{ l }}</span><button class="pr-2 text-red-400" @click="dropLoc(li)">✕</button></span></div>
            <div class="flex gap-2 mt-2"><input v-model="locDraft" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Например: таверна, лес, школьный двор" @keyup.enter="addLoc" /><button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="addLoc">+</button></div>
          </div>
        </div>
        <div>
          <div class="text-xs text-gray-400 mb-1">Персонажи (у каждого своя карточка, сцена и чат)</div>
          <div class="flex flex-wrap gap-2">
            <span v-for="c in chars.list" :key="c.id" class="inline-flex items-center rounded-full text-sm" :class="c.id === chars.active ? 'bg-pink-700' : 'bg-gray-800'">
              <button class="px-3 py-1" @click="pickChar(c.id)">{{ c.name }}</button>
              <button class="pr-2 text-red-300" @click="dropChar(c.id)">✕</button>
            </span>
          </div>
          <div class="flex gap-2 mt-2">
            <input v-model="charName" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Имя нового персонажа" />
            <button class="px-3 rounded-lg bg-fuchsia-600 text-sm" @click="newChar">＋</button>
          </div>
        </div>
        <div>
          <div class="text-xs text-gray-400 mb-1">Аватар персонажа</div>
          <div class="flex items-center gap-3">
            <img v-if="ui.card.avatar" :src="ui.card.avatar" class="w-14 h-14 rounded-full object-cover" />
            <button class="px-3 py-1 rounded-lg bg-gray-800 text-sm" @click="$refs.avatarFile.click()">Выбрать из галереи</button>
            <button v-if="ui.card.avatar" class="px-3 py-1 rounded-lg bg-gray-800 text-sm" @click="setAvatar('')">Убрать</button>
            <input ref="avatarFile" type="file" accept="image/*" class="hidden" @change="pickAvatar" />
          </div>
          <input v-if="loved.length > 4" v-model="lovedQuery" class="w-full mt-2 bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Поиск по заметке, тегам, автору" />
          <div v-if="lovedWithoutFull" class="mt-2 flex items-center gap-2 text-xs">
            <button class="px-3 py-1.5 rounded-lg bg-gray-800 disabled:opacity-50" :disabled="lovedRefreshing" @click="refreshOriginals">{{ lovedRefreshing ? 'Загрузка оригиналов…' : 'Обновить оригиналы (' + lovedWithoutFull + ')' }}</button>
            <span v-if="lovedNote" class="text-gray-400">{{ lovedNote }}</span>
          </div>
          <div v-if="loved.length" class="flex gap-2 mt-2 overflow-x-auto">
            <img v-for="l in lovedFiltered" :key="l.key" :src="l.thumb" class="w-14 h-14 rounded-lg object-cover shrink-0 cursor-zoom-in" @click.stop="lovedOpen = l" />
          </div>
          <p v-if="loved.length" class="text-[11px] text-gray-500">Нажмите на арт, чтобы посмотреть его и заметку ИИ.</p>
        </div>
        <div>
          <div class="rounded-lg bg-gray-900/60 p-2 mb-3">
            <div class="text-xs text-gray-400 mb-1">Ваш характер (ИИ подстраивает тон и манеру под это)</div>
            <textarea :value="meCharText()" rows="3" maxlength="600" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Например: люблю юмор и короткие ответы, не люблю нравоучения, эмоциональный, но не драматичный" @change="e => meCharSave(e.target.value)"></textarea>
          </div>
          <div class="rounded-lg bg-gray-900/60 p-2 mb-3">
            <div class="text-xs text-gray-400 mb-1">Что ИИ думает о вас (он сам обновляет, можно править, до 600 символов)</div>
            <textarea :value="opinionText()" rows="4" maxlength="600" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" @change="e => opinionSave(e.target.value)"></textarea>
          </div>
          <div class="rounded-lg bg-gray-900/60 p-2 text-xs text-gray-300 mb-3">
            <div class="text-gray-400 mb-1">Расход ИИ на этом устройстве</div>
            <div>Сегодня: {{ usageInfo().today.req }} запр., вход {{ usageInfo().today.inp }}, выход {{ usageInfo().today.out }} токенов</div>
            <div>За месяц: {{ usageInfo().month.req }} запр., вход {{ usageInfo().month.inp }}, выход {{ usageInfo().month.out }} токенов</div>
          </div>
          <div class="text-xs text-gray-400 mb-1">Карточка персонажа (для отыгрыша)</div>
          <div class="flex flex-wrap gap-2 mb-2">
            <input v-model="cardName" class="min-w-0 basis-full flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Имя или описание: Эльдреда Санбрингер, я её друг" />
            <label class="flex items-center gap-2 text-xs text-gray-300 mb-2"><input v-model="cardUseRules" type="checkbox" /> Сверяться с моими правилами ИИ ({{ rules.length }})</label>
            <button class="px-3 py-2 rounded-lg bg-indigo-700 text-sm" :disabled="cardBusy || !cardName.trim()" @click="generateCard">{{ cardBusy ? 'Создаю…' : '✨ Создать' }}</button>
          </div>
          <p v-if="cardNote" class="text-xs text-yellow-300 mb-2">{{ cardNote }}</p>
          <div class="flex flex-wrap items-center gap-2 mb-2 text-xs">
            <select v-if="cardTemplates.length" v-model="cardTplId" class="bg-black/30 rounded-lg px-2 py-1"><option value="">Из шаблона…</option><option v-for="t in cardTemplates" :key="t.id" :value="t.id">{{ t.name }}</option></select>
            <button v-if="cardTplId" class="px-2 py-1 rounded bg-indigo-800" @click="useTemplate">Применить</button>
            <button v-if="cardTplId" class="px-2 py-1 rounded bg-red-900" @click="removeTemplate">Удалить шаблон</button>
            <button class="px-2 py-1 rounded bg-gray-800" @click="saveTemplate">💾 Сохранить карточку как шаблон</button>
          </div>
          <input v-for="f in cardFields" :key="f.id" v-model="ui.card[f.id]" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm mb-1" :placeholder="f.label" @change="saveUiNow" />
          <div class="text-xs text-gray-400 mt-2 mb-1">Конспект сцены (ИИ ведёт его сам, можно править)</div>
          <textarea v-model="scene" rows="3" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Пока пусто — появится после первых реплик в роли" @change="saveSceneNow"></textarea>
        </div>
        <div>
          <div class="text-xs text-gray-400 mb-1">Роль ИИ (для отыгрыша). Пусто — обычный помощник</div>
          <textarea v-model="ui.role" rows="4" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Ты — Лаймалиция, весёлая и дерзкая. Говоришь коротко, всегда в образе…" @change="saveUiNow"></textarea>
        </div>
      </div>
      </section>

      <AiTasteNoteCard />

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">📌 Постоянные правила ({{ rules.length }})</div>
        <input v-if="rules.length > 4" v-model="ruleSearch" class="w-full bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="🔍 Поиск по правилам" />
        <div v-if="!rules.length" class="text-xs text-gray-400">Пока пусто. Напишите ИИ «запомни: …» или добавьте тут.</div>
        <div v-for="(r, i) in rules" v-show="!ruleSearch || r.toLowerCase().includes(ruleSearch.toLowerCase())" :key="i" class="flex items-start gap-2 text-sm">
          <span class="flex-1">{{ r }}</span>
          <button class="text-red-400 px-1" @click="delRule(i)">✕</button>
        </div>
        <div class="flex gap-2">
          <input v-model="ruleDraft" class="flex-1 bg-black/30 rounded-lg px-3 py-2 text-sm" placeholder="Новое правило" @keyup.enter="addRule" />
          <button class="px-3 rounded-lg bg-fuchsia-600" @click="addRule">+</button>
        </div>
        <button class="px-3 py-1.5 rounded-lg bg-gray-800 text-sm" :disabled="rulesBusy || !rules.length" @click="runRulesCheck">{{ rulesBusy ? 'Проверяю…' : '🔍 Проверить правила на конфликты' }}</button>
        <p v-if="rulesNote" class="text-xs whitespace-pre-wrap text-gray-300">{{ rulesNote }}</p>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <AiChainEditor :cfg="aiCfg" :autosave="true" />
      </section>
      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">🎭 Подбор по настроению</div>
        <div class="flex flex-wrap gap-2">
          <button v-for="m in moods" :key="m" class="px-3 py-1 rounded-full text-xs bg-gray-800" @click="mood(m)">{{ m }}</button>
        </div>
        <div class="flex gap-2"><input v-model="moodText" class="flex-1 bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Своё: например, тёплое с котами" @keyup.enter="mood(moodText)" /><button class="px-3 py-2 rounded-xl bg-pink-600 text-sm" @click="mood(moodText)">Найти</button></div>
        <p class="text-xs text-gray-400">ИИ подберёт теги, а вы нажмёте «🔎 Искать»: поиск идёт по вашим правилам и рейтингу. Лента не меняется.</p>
      </section>
      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="font-medium">🧠 Заметки о вас ({{ notes.length }})</div>
        <div v-if="!notes.length" class="text-xs text-gray-400">ИИ ещё ничего не записал.</div>
        <div v-for="(n, i) in notes" :key="i" class="flex items-start gap-2 text-sm">
          <span class="flex-1">{{ n }}</span>
          <button class="text-red-400 px-1" @click="delNote(i)">✕</button>
        </div>
      </section>

      <section class="bf-card p-4 rounded-2xl space-y-2">
        <div class="flex items-center justify-between"><div class="font-medium">❤️ Любимые арты ({{ loved.length }})</div><button v-if="loved.length" class="px-3 py-1 rounded-lg bg-pink-600 text-sm" :disabled="lovedBusy" @click="lovedFeed">{{ lovedBusy ? 'Загружаю…' : '▶ Лента' }}</button></div>
        <label v-if="loved.length" class="flex items-center gap-2 text-sm mt-2"><input v-model="lovedOnly" type="checkbox" @change="setLovedOnly(lovedOnly)" /> Основная лента только из этих артов</label>
        <p v-if="lovedNote" class="text-xs text-yellow-300">{{ lovedNote }}</p>
        <div v-if="!loved.length" class="text-xs text-gray-400">Пусто.</div>
        <div v-for="l in lovedFiltered.slice(0, 20)" :key="l.key" class="flex items-start gap-2 text-sm">
          <span class="flex-1 truncate">{{ l.key }}<template v-if="l.note"> — {{ l.note }}</template></span>
          <button class="text-red-400 px-1" @click="delLoved(l.key)">✕</button>
        </div>
      </section>

      <router-link to="/profile/analytics" class="block text-center text-sm text-gray-400 underline">История изменений и отмена правок ИИ — в «Аналитике»</router-link>
    </div>

    <section v-if="diary.length" class="bf-card p-4 rounded-2xl space-y-2 mt-3">
      <div class="font-medium">📔 Дневник вкуса ({{ diary.length }})</div>
      <details v-for="d in diary.slice().reverse()" :key="d.at" class="text-sm">
        <summary class="cursor-pointer">{{ new Date(d.at).toLocaleDateString('ru-RU') }}<button class="ml-2 text-red-300 text-xs" @click.prevent="delDiary(d.at)">✕</button></summary>
        <p class="whitespace-pre-wrap text-gray-300 mt-1">{{ d.text }}</p>
      </details>
    </section>
    <AiAssistantSheet v-if="sheet" :post="null" mode="chat" :preset="preset" @close="closeSheet" />
    <div v-if="tiles" class="fixed inset-0 z-50 bg-black overflow-y-auto">
      <button class="fixed top-3 right-3 z-50 bg-black/60 rounded-full w-9 h-9" @click="tiles = false">✕</button>
      <AiTiles />
    </div>
  </div>
            <div v-if="lovedOpen" class="fixed inset-0 z-[120] bg-black/90 flex flex-col items-center justify-center p-2 gap-2" @click.self="lovedOpen = null">
              <!-- 1.2x the size of the original viewer (70vh tall, screen wide), aspect kept -->
              <img :src="lovedOpen.full || lovedOpen.thumb" @error="fallbackThumb($event)" @click.stop="lovedOpen = null" class="rounded-lg" style="max-height: 84vh; max-width: 115vw; width: auto; height: auto" />
              <p class="text-xs text-gray-300 text-center max-w-md">{{ lovedOpen.artist ? 'Автор: ' + lovedOpen.artist : '' }}{{ lovedOpen.character ? ' · Персонаж: ' + lovedOpen.character : '' }}</p>
              <p v-if="lovedOpen.tags" class="text-[11px] text-gray-400 text-center max-w-md break-words">{{ lovedOpen.tags }}</p>
              <p v-if="lovedOpen.note" class="text-xs text-amber-200 text-center max-w-md">Заметка ИИ: {{ lovedOpen.note }}</p>
            </div>
</template>

<script>
import AiAssistantSheet from '../components/AiAssistantSheet.vue';
import AiTiles from '../components/AiTiles.vue';
import AiTasteNoteCard from '../components/AiTasteNoteCard.vue';
import { loadRules, saveRules, addRules, loadNotes, saveNotes, loadAiConfig, callAi, readUsage, usageTotals } from '../services/aiAssistant';
import { loadMeChar, saveMeChar, loadLearnedMe, saveLearnedMe, loadOpinion, saveOpinion } from '../services/rpExtras';
import { loadLoved, removeLoved, updateLovedLinks } from '../services/lovedArts';
import { AI_UI_ITEMS, CARD_FIELDS, MEMORY_CHOICES, loadScene, saveScene, loadUi, saveUi, loadPresets, savePreset, deletePreset, applyPreset, isBuiltin } from '../services/aiUi';
import AiChainEditor from '../components/AiChainEditor.vue';
import { loadDiary, removeDiary } from '../services/aiDiary.js';
import { isLovedOnly, setLovedOnly } from '../services/lovedOnly.js';
import { loadChars, addChar, switchChar, deleteChar, snapshotActive, deactivateChar } from '../services/aiChars';
import { loadArchive, saveAndStartNew, openArchived, deleteArchived } from '../services/aiArchive';
import { loadCardTemplates, saveCardTemplate, deleteCardTemplate, applyCardTemplate } from '../services/cardTemplates';
import { checkRules } from '../services/aiChecks';
import { loadRel, saveRel, loadRpLen, saveRpLen, RP_LENGTHS, allScenarios, deleteScenario, loadRpPrefs, saveRpPrefs, RP_GENRES, RP_TONES, RP_SPEECH, loadDict, saveDict, RP_BUTTON_GROUPS, loadRpHidden, saveRpHidden } from '../services/rpExtras';
import BooruService from '../services/BooruService';
import { setSearchSession } from '../services/searchSession';
import { profileKey } from '../services/profileKey.js';

export default {
  name: 'AiHub',
  components: { AiAssistantSheet, AiTiles, AiTasteNoteCard, AiChainEditor },
  data() {
    return {
      rpCollapsed: false,
      rotateOn: (() => { try { return localStorage.getItem(profileKey('booru-ai-rotate')) === '1'; } catch { return false; } })(),
      webOn: (() => { try { return localStorage.getItem(profileKey('booru-ai-web')) === '1'; } catch { return false; } })(),
      replaceHints: (() => { try { return localStorage.getItem(profileKey('booru-ai-replace-hints')) === '1'; } catch { return false; } })(),
      quietOn: (() => { try { return localStorage.getItem(profileKey('booru-ai-quiet')) === '1'; } catch { return false; } })(),
      typingOn: (() => { try { return localStorage.getItem(profileKey('booru-ai-typing')) !== '0'; } catch { return true; } })(),
      showBlocked: (() => { try { return localStorage.getItem(profileKey('booru-ai-show-blocked')) === '1'; } catch { return false; } })(),
      shortOn: (() => { try { return localStorage.getItem(profileKey('booru-ai-short')) === '1'; } catch { return false; } })(), rpPrefs: loadRpPrefs(), dict: loadDict(), btnGroups: RP_BUTTON_GROUPS, rpHidden: loadRpHidden(), btnOpen: false, locDraft: '', speeches: RP_SPEECH, genres: RP_GENRES, tones: RP_TONES, rulesBusy: false, rulesNote: '', rel: loadRel(), rpLen: loadRpLen(), rpLens: RP_LENGTHS, scenList: allScenarios(),
      cardName: '', cardBusy: false, cardNote: '', cardUseRules: false,
      archive: loadArchive(), cardTemplates: loadCardTemplates(), cardTplId: '', sheet: false, tiles: false, chars: loadChars(), charName: '', ui: loadUi(), cardFields: CARD_FIELDS, scene: loadScene(), uiItems: AI_UI_ITEMS, memoryChoices: MEMORY_CHOICES, presets: loadPresets(), presetName: '', presetNote: '', ruleSearch: '', lovedBusy: false, aiCfg: loadAiConfig() || { provider: 'openai', key: '', model: '', url: '' }, moods: ['Уютное', 'Эпичное', 'Спокойное', 'Романтичное', 'Грустное', 'Весёлое'], moodText: '', diary: loadDiary(), lovedOnly: isLovedOnly(), lovedNote: '', preset: '', ruleDraft: '',
      rules: loadRules(), notes: loadNotes(), loved: loadLoved(), lovedOpen: null, lovedQuery: '', lovedRefreshing: false,
      cards: [
        { id: 'chat', icon: '💬', title: 'Чат с ИИ', sub: 'Спросить или дать команду' },
        { id: 'tiles', icon: '✨', title: 'ИИ подборка', sub: 'Арты по вашим вкусам' },
        { id: 'tags', icon: '🧹', title: 'Навести порядок в тегах', sub: 'ИИ предложит правки' },
        { id: 'week', icon: '📅', title: 'Отчёт за неделю', sub: 'Что изменилось во вкусе' },
        { id: 'taste', icon: '🎯', title: 'Что мне нравится?', sub: 'Разбор ваших вкусов' },
      ],
    };
  },
  computed: {
    lovedWithoutFull() { return this.loved.filter(x => !x.full).length; },
    lovedFiltered() { const q = this.lovedQuery.trim().toLowerCase(); if (!q) return this.loved; return this.loved.filter(l => [l.note, l.tags, l.artist, l.character].some(x => String(x || '').toLowerCase().includes(q))); },
  },
  methods: {
    async generateCard() {
      const name = this.cardName.trim();
      const cfg = loadAiConfig();
      if (!name) return;
      if (!cfg || !cfg.key) { this.cardNote = 'Сначала добавьте подключение ИИ.'; return; }
      this.cardBusy = true; this.cardNote = '';
      try {
        // Fills every card field; with the switch on, the card must also follow the user's own AI rules
        const rulesText = this.cardUseRules && this.rules.length ? '\n\nПравила пользователя для ИИ (карточка обязана им соответствовать, особенно в поле limits):\n' + this.rules.map(x => '- ' + x).join('\n') : '';
        const system = 'Ты составляешь карточку персонажа для ролевой игры. Ответ — ТОЛЬКО JSON с ключами: name, look, character, speech, callMe, limits. Значения — короткие строки на русском. callMe — как персонаж обращается к собеседнику. limits — что в отыгрыше нельзя, коротко. Персонаж должен быть взрослым, если в его описании не сказано иное. Если не знаешь персонажа, опиши общими словами и не выдумывай факты.' + rulesText;
        // Free text is a brief: who the character is and how the user relates to them
        const raw = await callAi(cfg, system, [{ role: 'user', content: name }], '', 900);
        const m = String(raw || '').match(/\{[\s\S]*\}/);
        const obj = m ? JSON.parse(m[0]) : null;
        if (!obj) throw new Error('не вышло разобрать ответ');
        for (const f of this.cardFields) if (typeof obj[f.id] === 'string') this.ui.card[f.id] = obj[f.id].slice(0, 600);
        // The name is the part before the first comma, so «Эльдреда Санбрингер, я её друг» keeps only the name
        if (!this.ui.card.name) this.ui.card.name = name.split(/[,—–]/)[0].trim().slice(0, 60);
        saveUi(this.ui);
        this.cardNote = 'Карточка создана. Проверьте и поправьте поля под вашу ситуацию.';
      } catch (e) { this.cardNote = 'Не получилось создать карточку: ' + (e && e.message ? e.message : 'ошибка'); }
      this.cardBusy = false;
    },
    toggleRotate(on) { try { localStorage.setItem(profileKey('booru-ai-rotate'), on ? '1' : '0'); } catch { /* ignore */ } this.rotateOn = !!on; },
    toggleWeb(on) { try { localStorage.setItem(profileKey('booru-ai-web'), on ? '1' : '0'); } catch { /* ignore */ } this.webOn = !!on; },
    toggleReplaceHints(on) { try { localStorage.setItem(profileKey('booru-ai-replace-hints'), on ? '1' : '0'); } catch { /* ignore */ } this.replaceHints = !!on; },
    toggleShort(on) { try { localStorage.setItem(profileKey('booru-ai-short'), on ? '1' : '0'); } catch { /* ignore */ } this.shortOn = !!on; },
    toggleQuiet(on) { try { localStorage.setItem(profileKey('booru-ai-quiet'), on ? '1' : '0'); } catch { /* ignore */ } this.quietOn = !!on; },
    toggleTyping(on) { try { localStorage.setItem(profileKey('booru-ai-typing'), on ? '1' : '0'); } catch { /* ignore */ } this.typingOn = !!on; },
    toggleShowBlocked(on) { try { localStorage.setItem(profileKey('booru-ai-show-blocked'), on ? '1' : '0'); } catch { /* ignore */ } this.showBlocked = !!on; },
    open(c) {
      if (c.id === 'tiles') { this.tiles = true; return; }
      this.preset = c.id === 'tags'
        ? 'Посмотри мои списки тегов (блок, любимые, правила) и наведи порядок: убери дубли и противоречия, предложи что добавить.'
        : c.id === 'week' ? 'Сделай отчёт за неделю: что изменилось в моих вкусах, что я стал смотреть чаще или реже, и какие правила или теги стоит добавить.'
        : c.id === 'taste' ? 'Опиши подробно, что мне нравится и что нет, по моим вкусам и заметкам.' : '';
      this.sheet = true;
    },
    closeSheet() { this.sheet = false; this.preset = ''; this.rules = loadRules(); this.notes = loadNotes(); this.loved = loadLoved(); this.diary = loadDiary(); },
    addRule() { if (this.ruleDraft.trim()) { addRules([this.ruleDraft]); this.rules = loadRules(); this.ruleDraft = ''; } },
    delRule(i) { this.rules = this.rules.filter((_, k) => k !== i); saveRules(this.rules); },
    delNote(i) { this.notes = this.notes.filter((_, k) => k !== i); saveNotes(this.notes); },
    async lovedFeed() {
      this.lovedBusy = true; this.lovedNote = '';
      const posts = [];
      for (const l of this.loved) {
        try {
          const ads = BooruService.adapters || [];
          const ad = ads.find(a => a.name === l.source || a.source === l.source) || ads[0];
          const rows = ad ? await ad.getPosts({ tags: `id:${l.id}`, page: 1, limit: 1, skipSort: true }) : [];
          if (rows && rows[0]) posts.push(rows[0]);
        } catch { /* skip this one */ }
      }
      this.lovedBusy = false;
      if (!posts.length) { this.lovedNote = 'Не удалось загрузить арты (нужна сеть и тот же источник).'; return; }
      setSearchSession({ posts, loadMore: async () => posts });
      this.$router.push({ name: 'Viewer', params: { source: 'search' }, query: { start: 0, postId: posts[0].id } });
    },
    isBuiltin,
    mood(m) { const t = String(m || '').trim(); if (!t) return; this.preset = `Хочу арты под настроение: ${t}. Подбери 3-6 английских booru-тегов под это настроение с учётом моих вкусов и правил, верни их в поле "search", а в "say" одной фразой скажи, что ищешь. Действий не делай.`; this.moodText = ''; this.sheet = true; },
    delDiary(at) { removeDiary(at); this.diary = loadDiary(); },
    setLovedOnly,
    saveRelNow() { saveRel(this.rel); },
    castSet(i, v) { const t = String(v || '').trim().slice(0, 1200); const list = [...this.rpPrefs.cast]; if (t) list[i] = t; else list.splice(i, 1); this.rpPrefs.cast = list; this.savePrefsNow(); },
  castAdd() { this.rpPrefs.cast = [...this.rpPrefs.cast, 'Новый персонаж: характер'].slice(0, 20); this.savePrefsNow(); },
  castDel(i) { this.rpPrefs.cast = this.rpPrefs.cast.filter((_, k) => k !== i); this.savePrefsNow(); },
    savePrefsNow() { saveRpPrefs(this.rpPrefs); },
    saveDictNow() { saveDict(this.dict); },
    toggleGroup(id, on) { this.rpHidden = on ? this.rpHidden.filter(x => x !== id) : [...this.rpHidden, id]; saveRpHidden(this.rpHidden); },
    addLoc() { const t = this.locDraft.trim().slice(0, 40); if (!t || this.rpPrefs.locations.length >= 12) return; this.rpPrefs.locations.push(t); this.locDraft = ''; this.savePrefsNow(); },
    dropLoc(i) { this.rpPrefs.locations.splice(i, 1); this.savePrefsNow(); },
    async runRulesCheck() { this.rulesBusy = true; this.rulesNote = ''; const r = await checkRules(this.aiCfg, this.rules); this.rulesNote = r.ok ? r.text : r.error; this.rulesBusy = false; },
    setLenNow(id) { this.rpLen = id; saveRpLen(id); },
    dropScenario(s) { if (!window.confirm('Удалить сценарий «' + s.title + '»?')) return; deleteScenario(s.id); this.scenList = allScenarios(); },
    refreshTemplates() { this.cardTemplates = loadCardTemplates(); this.cardTplId = ''; },
    saveTemplate() {
      const name = window.prompt('Название шаблона (например, «Тсундере»):', this.ui.card.name || '');
      if (!name || !name.trim()) return;
      if (saveCardTemplate(name, this.ui.card)) { this.refreshTemplates(); this.cardNote = 'Шаблон сохранён.'; }
    },
    useTemplate() {
      this.ui.card = applyCardTemplate(this.cardTplId, this.ui.card);
      saveUi(this.ui);
      this.cardNote = 'Поля взяты из шаблона. Имя персонажа осталось прежним.';
      this.cardTplId = '';
    },
    removeTemplate() {
      if (!this.cardTplId || !window.confirm('Удалить шаблон?')) return;
      deleteCardTemplate(this.cardTplId); this.refreshTemplates();
    },
    // Original failed to load: show the preview instead (once, so a broken preview cannot loop)
    fallbackThumb(e) { const t = this.lovedOpen && this.lovedOpen.thumb; if (t && e.target.src !== t) e.target.src = t; },
    // Saved arts from before originals were kept: fetch each one again by its id (at most 40 at a time)
    async refreshOriginals() {
      this.lovedRefreshing = true; this.lovedNote = '';
      let done = 0;
      for (const a of this.loved.filter(x => !x.full).slice(0, 40)) {
        try {
          const id = String(a.id || '').replace(/\D/g, '');
          const rows = id ? await BooruService.getPosts({ tags: 'id:' + id, limit: 1, page: 1 }) : [];
          const p = (rows || [])[0];
          if (p) { updateLovedLinks(a.key, { full: p.large_file_url || p.file_url || '', thumb: p.preview_file_url || p.sample_url || a.thumb || '' }); done++; }
        } catch { /* skip this one */ }
      }
      this.loved = loadLoved();
      this.lovedRefreshing = false;
      this.lovedNote = 'Обновлено: ' + done + '. Остальные не нашлись на текущем сайте.';
    },
    refreshArchive() { this.archive = loadArchive(); },
    archiveNew() { if (saveAndStartNew()) this.refreshArchive(); },
    openSaved(id) { if (openArchived(id)) this.refreshArchive(); },
    removeSaved(id) { if (window.confirm('Удалить сохранённый разговор?')) { deleteArchived(id); this.refreshArchive(); } },
    refreshChars() { this.chars = loadChars(); this.ui = loadUi(); this.scene = loadScene(); },
    newChar() { if (addChar(this.charName)) { this.charName = ''; this.refreshChars(); } },
    usageInfo() { return usageTotals(readUsage()); },
    meCharText() { return loadMeChar(); },
    meCharSave(v) { saveMeChar(v); },
    opinionText() { return loadOpinion(); },
    opinionSave(v) { saveOpinion(v); },
    meLearnedList() { return loadLearnedMe(); },
    meLearnedDel(i) { saveLearnedMe(loadLearnedMe().filter((_, k) => k !== i)); },
    meLearnedClear() { if (window.confirm('Очистить всё, что ИИ записал о вашем характере?')) saveLearnedMe([]); },
    pickChar(id) {
      // Tapping the active character again turns it off
      const ok = id === this.chars.active ? deactivateChar() : switchChar(id);
      if (ok) this.refreshChars();
    },
    dropChar(id) { if (window.confirm('Удалить персонажа вместе с его чатом?')) { deleteChar(id); this.refreshChars(); } },
    setAvatar(v) { this.ui.card.avatar = v; this.saveUiNow(); snapshotActive(); },
    async avatarFromLoved(l) {
      try { const r = await fetch(l.thumb); const b = await r.blob(); this.setAvatar(await this.shrink(URL.createObjectURL(b))); } catch { this.setAvatar(l.thumb); }
    },
    async pickAvatar(e) {
      const f = e.target.files && e.target.files[0]; e.target.value = '';
      if (f) this.setAvatar(await this.shrink(URL.createObjectURL(f)));
    },
    shrink(url) {
      return new Promise(res => {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const s = Math.min(img.width, img.height); c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128); res(c.toDataURL('image/jpeg', 0.8)); };
        img.onerror = () => res('');
        img.src = url;
      });
    },
    saveSceneNow() { saveScene(this.scene); },
    saveUiNow() { saveUi(this.ui); },
    toggleItem(id) { this.ui.hidden = this.ui.hidden.includes(id) ? this.ui.hidden.filter(x => x !== id) : [...this.ui.hidden, id]; this.saveUiNow(); },
    usePreset(name) { const ui = applyPreset(name); if (ui) { this.ui = ui; this.presetNote = `Включён набор «${name}»`; } },
    makePreset() {
      let talk = false; try { talk = localStorage.getItem('booru-ai-talk') === 'on'; } catch { /* off */ }
      if (savePreset(this.presetName, this.ui, talk)) { this.presets = loadPresets(); this.presetNote = 'Набор сохранён'; this.presetName = ''; } else this.presetNote = 'Нужно другое имя';
    },
    dropPreset(n) { deletePreset(n); this.presets = loadPresets(); },
    delLoved(k) { removeLoved(k); this.loved = loadLoved(); },
  },
};
</script>
