<!--
  "⋯" → ИИ-помощник and the two tag pickers ("Не нравится" / "Очень нравится").
  mode: 'chat' | 'dislike' | 'love'. The API key is the user's own and stays on
  this device (localStorage, not part of profile exports).
-->
<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[65] flex flex-col justify-end" :class="full ? 'bg-gray-950' : ''" role="dialog" aria-modal="true">
      <div v-if="!full" class="sheet-backdrop absolute inset-0 bg-black opacity-70" @click="$emit('close')"></div>
      <div class="sheet-panel relative bg-gray-900 flex flex-col text-white" :class="full ? 'w-full h-full rounded-none border-0 pt-[env(safe-area-inset-top,0px)]' : 'rounded-2xl border border-gray-700 shadow-2xl mx-2'" :style="full ? '' : 'max-height: 78vh; max-height: 78dvh; margin-bottom: calc(env(safe-area-inset-bottom, 0px) + 64px)'" @touchstart.stop @touchmove.stop @touchend.stop @wheel.stop>
        <div class="shrink-0 flex items-center justify-between px-4 pt-4 pb-2">
          <h2 class="text-lg font-semibold">{{ title }}</h2>
          <div class="flex gap-2">
            <button v-if="tiles" class="px-2 py-1 text-sm text-gray-300" @click="tiles = false">← Чат</button>
            <button v-if="mode === 'chat' && !setup && !tiles" class="px-2 py-1 text-sm text-gray-300" title="Разговоры" @click="toggleChatMenu">📚</button>
            <button v-if="mode === 'chat' && !setup && !tiles && messages.length" class="px-2 py-1 text-sm text-gray-300" title="Очистить историю" @click="wipeChat">🗑</button>
            <button v-if="mode === 'chat' && !setup" class="px-2 py-1 text-sm text-gray-300" @click="setup = true; refreshUsage()">⚙️</button>
            <button class="px-2 py-1 text-gray-300" @click="$emit('close')">✕</button>
          </div>
        </div>
        <div v-if="mode === 'chat' && !setup && !tiles && archived.length" class="flex gap-2 overflow-x-auto px-3 py-2 text-xs border-b border-gray-800">
          <span class="shrink-0 px-3 py-1 rounded-full bg-pink-700 text-white">Текущий</span>
          <button v-for="a in archived" :key="a.id" class="shrink-0 max-w-[10rem] truncate px-3 py-1 rounded-full bg-gray-800 text-gray-200" :title="a.title" @click="openChat(a.id)">{{ a.title }}</button>
        </div>
        <div v-if="chatMenu" class="absolute right-2 top-14 z-[70] w-64 max-h-[60vh] overflow-y-auto rounded-xl bg-gray-900 border border-gray-700 p-2 shadow-xl text-sm">
          <button class="w-full text-left px-2 py-2 rounded bg-gray-800 mb-2" @click="archiveNow">💾 Сохранить этот и начать новый</button>
          <p v-if="!archived.length" class="text-xs text-gray-500 px-1">Сохранённых разговоров пока нет.</p>
          <div v-for="a in archived" :key="a.id" class="flex items-center gap-2 px-1 py-1">
            <span class="flex-1 min-w-0 truncate">{{ a.title }}</span>
            <button class="px-2 py-1 rounded bg-indigo-800 text-xs" @click="openChat(a.id)">Открыть</button>
          </div>
        </div>
        <p v-if="notice" class="fade-in shrink-0 mx-4 mb-2 px-3 py-2 rounded-lg text-sm bg-green-900/60 text-green-200">{{ notice }}</p>

        <!-- Tag pickers -->
        <div v-if="mode !== 'chat'" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" style="touch-action: pan-y">
          <p class="text-sm text-gray-400 mb-2">{{ mode === 'dislike' ? 'Выберите, что именно не понравилось (можно не выбирать ничего — тогда просто оценка арта).' : 'Почему понравился арт? Выберите, что именно очень нравится (можно не выбирать ничего).' }}</p>
          <div class="flex flex-wrap gap-2">
            <button v-for="(t, i) in tags" :key="t" :style="{ animationDelay: Math.min(i, 20) * 18 + 'ms' }" class="pop-in press px-3 py-1.5 rounded-full text-sm border" :class="picked.includes(t) ? (mode === 'dislike' ? 'bg-red-700 border-red-500' : 'bg-orange-600 border-orange-400') : 'bg-gray-800 border-gray-700'" @click="toggle(t)">{{ t }}</button>
          </div>
          <textarea v-if="mode === 'dislike'" v-model="dislikeWhy" rows="2" maxlength="200" class="mt-4 w-full bg-gray-800 rounded-lg px-3 py-2 text-sm" placeholder="Почему не понравилось (своими словами, необязательно)"></textarea>
          <button class="mt-4 w-full py-3 rounded-xl font-semibold" :class="mode === 'dislike' ? 'bg-red-700' : 'bg-orange-600'" :disabled="busy" @click="applyPicked">{{ mode === 'dislike' ? '👎 Не нравится' : '🔥 Очень нравится' }}{{ picked.length ? ` (${picked.length})` : '' }}</button>
        </div>

        <!-- Settings -->
        <div v-else-if="setup" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 space-y-3" style="touch-action: pan-y">
          <p class="text-sm text-gray-400">Нужен ваш собственный API-ключ. Он хранится только на этом устройстве и не попадает в экспорт профилей. Запросы идут напрямую к выбранному сервису; ему отправляются теги текущего арта, ваш текст и заметки о вашем вкусе. Картинка уходит только если вы сами нажмёте «Отметить на арте».</p>
          <label class="block text-sm">Сервис
            <select v-model="cfg.provider" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" @change="onProvider">
              <option v-for="(p, id) in providers" :key="id" :value="id">{{ p.label }}</option>
            </select>
          </label>
          <label class="block text-sm">API-ключ
            <input v-model="cfg.key" type="text" autocomplete="off" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" placeholder="sk-..." />
          </label>
          <label class="block text-sm">Модель
            <input v-model="cfg.model" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" :placeholder="providers[cfg.provider].model" />
          </label>
          <label v-if="cfg.provider === 'custom'" class="block text-sm">Адрес (…/chat/completions)
            <input v-model="cfg.url" class="mt-1 w-full bg-gray-800 rounded-lg px-3 py-2" placeholder="https://…/v1/chat/completions" />
          </label>
          <label class="block text-sm">Лимит запросов в день (0 — без лимита)
            <input v-model.number="cfg.dailyLimit" type="number" min="0" class="w-full mt-1 bg-gray-900 rounded-lg px-3 py-2 text-sm" placeholder="0" />
          </label>
          <AiChainEditor :cfg="cfg" class="bg-gray-800 rounded-lg px-3 py-2" />
          <button class="w-full py-3 rounded-xl bg-blue-600 font-semibold" @click="saveCfg">Сохранить</button>
          <div class="text-xs text-gray-300 bg-gray-800 rounded-lg px-3 py-2">
            <div class="font-medium text-sm mb-1">📊 Расход токенов</div>
            <div>Сегодня: {{ usage.today.req }} запр., {{ fmt(usage.today.inp) }} вх. / {{ fmt(usage.today.out) }} исх.</div>
            <div>Этот месяц: {{ usage.month.req }} запр., {{ fmt(usage.month.inp) }} вх. / {{ fmt(usage.month.out) }} исх.</div>
            <div class="text-gray-500 mt-1">Считается по данным сервиса; цену смотрите в кабинете OpenRouter.</div>
          </div>
          <div class="pt-2">
            <div class="text-sm font-medium mb-1">🧠 Что ИИ помнит о вашем вкусе</div>
            <p v-if="!notes.length" class="text-xs text-gray-500">Пока пусто. ИИ сам добавит заметку, если вы скажете что-то о вкусе надолго. Можно написать и вручную.</p>
            <div v-for="(n, i) in notes" :key="i" class="flex justify-between gap-2 text-sm bg-gray-800 rounded-lg px-3 py-1.5 mb-1"><span>{{ n }}</span><button class="text-gray-400" @click="delNote(i)">✕</button></div>
            <div class="text-sm font-medium mt-3 mb-1">💖 Любимые арты ({{ loved.length }})</div>
            <p v-if="!loved.length" class="text-xs text-gray-500">Скажите ИИ «этот арт мне очень нравится», и он запомнит именно его.</p>
            <div class="flex flex-wrap gap-2"><div v-for="a in loved" :key="a.key" class="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-800"><img v-if="a.thumb" :src="a.thumb" class="w-full h-full object-cover" loading="lazy" /><button class="absolute top-0 right-0 text-xs bg-black/60 rounded-bl px-1" @click="delLoved(a.key)">✕</button></div></div>
            <div class="flex gap-2 mt-1"><input v-model="noteDraft" maxlength="160" class="flex-1 bg-gray-800 rounded-lg px-3 py-1.5 text-sm" placeholder="Новая заметка" @keyup.enter="addNote" /><button class="px-3 rounded-lg bg-gray-700 text-sm" @click="addNote">＋</button></div>
          </div>
        </div>

        <AiTiles v-else-if="tiles" />

        <!-- Marking regions on the art -->
        <div v-else-if="marking" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" style="touch-action: pan-y">
          <p class="text-sm text-gray-400 mb-2">Рисуйте пальцем карандашом: обводите или зарисовывайте места, затем выберите цвет: ＋ нравится или − не нравится. ИИ получит картинку с вашими кругами (нужна модель с поддержкой изображений).</p>
          <div class="flex gap-2 mb-2">
            <button class="flex-1 py-2 rounded-lg text-sm bg-gray-600" @click="tool = 'pen'">✏️ Карандаш</button>
          </div>
          <div class="flex gap-2 mb-2">
            <button class="flex-1 py-2 rounded-lg" :class="markVal > 0 ? 'bg-green-700' : 'bg-gray-800'" @click="markVal = 1">＋ Нравится</button>
            <button class="flex-1 py-2 rounded-lg" :class="markVal < 0 ? 'bg-red-700' : 'bg-gray-800'" @click="markVal = -1">− Не нравится</button>
          </div>
          <div v-if="imgUrl" class="relative select-none" :style="{ touchAction: tool === 'pen' ? 'none' : 'auto' }" @click="addMark" @pointerdown="penDown" @pointermove="penMove" @pointerup="penUp" @pointercancel="penUp">
            <img :src="imgUrl" class="w-full rounded-lg block" draggable="false" />
            <svg class="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline v-for="(m, i) in strokes" :key="'s' + i" :points="m.pts.map(p => `${p[0] * 100},${p[1] * 100}`).join(' ')" fill="none" :stroke="m.v > 0 ? '#22c55e' : '#ef4444'" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
            </svg>
          </div>
          <p v-else class="text-sm text-gray-400">{{ imgError || 'Загружаю арт…' }}</p>
          <input v-model="markNote" class="mt-3 w-full bg-gray-800 rounded-xl px-3 py-2 text-sm" placeholder="Пояснение (необязательно)" />
          <div class="flex gap-2 mt-3">
            <button class="px-4 py-3 rounded-xl bg-gray-800" @click="marks.pop()">↩︎</button>
            <button class="flex-1 py-3 rounded-xl bg-blue-600 font-semibold" :disabled="!imgUrl || !marks.length || busy" @click="sendMarks">{{ mode === 'strike' ? 'Готово' : 'Отправить ИИ' }}</button>
            <button class="px-4 py-3 rounded-xl bg-gray-800" @click="mode === 'strike' ? $emit('close') : (marking = false)">Назад</button>
          </div>
        </div>

        <!-- Chat -->
        <template v-else>
          <div ref="log" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2 space-y-2" style="touch-action: pan-y">
            <p v-if="!messages.length" class="text-sm text-gray-400">Можно просто поболтать или попросить: «что происходит на арте?». Напишите, например: «мне понравился этот арт из-за позы и цвета волос», «не нравится тег X», «добавь автора в любимые». Или нажмите «Спросить про теги».</p>
            <div v-for="(m, i) in messages" :key="i" class="chat-pop flex items-end gap-2" :class="m.role === 'user' ? 'justify-end' : 'justify-start'">
              <img v-if="m.role !== 'user' && ui.card.avatar" :src="ui.card.avatar" class="w-8 h-8 rounded-full object-cover shrink-0" />
              <div class="max-w-[88%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap" :class="m.role === 'user' ? 'bg-blue-700' : 'bg-gray-800'"><img v-if="m.art" :src="m.art" class="w-24 h-24 object-cover rounded-lg mb-1 cursor-zoom-in" @click="openFull(m.art)" />{{ typing && typing.i === i ? (m.shown || m.text).slice(0, typing.n) : (m.shown || m.text) }}<div v-if="m.via && m.role !== 'user'" class="text-[10px] text-gray-500 text-right mt-1">{{ m.via }}</div>
                <template v-if="m.media && m.media.length">
                  <template v-for="(a, k) in m.media" :key="k">
                    <video v-if="isVideoArt(a)" :src="a.file_url" class="w-full rounded-xl mt-2" autoplay loop muted playsinline controls />
                    <img v-else :src="a.file_url || a.large_file_url" class="w-full rounded-xl mt-2" loading="lazy" @error="a.fallback_url && a.file_url !== a.fallback_url && (a.file_url = a.fallback_url)" />
                  </template>
                </template></div>
              <button v-if="m.role !== 'user' && !m.check && !m.compare && !m.checking && cfg.key" class="self-end text-[11px] text-gray-400 px-1" @click="checkMsg(i)">🔍</button>
              <button v-if="m.role !== 'user' && ui.rpOnly" class="self-end text-[11px] text-gray-400 px-1" @click="likeMsg(i)">👍</button>
            </div>
    <div v-if="bookOpen" class="fixed inset-0 z-[130] bg-black/80 flex items-center justify-center p-3" @click.self="closeBook">
      <div class="relative w-full max-w-md">
        <div class="flex gap-1 mb-1 px-2 flex-wrap">
          <button v-for="t in bookTabsShown()" :key="t.id" class="px-3 py-1 rounded-t-lg text-sm text-stone-800" :class="bookTab === t.id ? 'bg-amber-50' : 'bg-amber-200/70'" @click="setBookTab(t.id)">{{ pinned.includes(t.id) ? '★ ' : '' }}{{ t.label }}</button>
          <button class="px-2 py-1 rounded-t-lg text-xs bg-amber-950 text-amber-200" @click="togglePin">★ закладка</button>
          <button class="px-2 py-1 rounded-t-lg text-xs bg-amber-950 text-amber-200" @click="exportBook">⤓ экспорт</button>
        </div>
        <div class="relative" style="aspect-ratio: 736 / 490">
          <img :src="bookBg" alt="" class="absolute inset-0 w-full h-full select-none pointer-events-none" draggable="false" />
          <div :key="'L' + bookTab" class="book-turn absolute overflow-auto text-stone-800 text-sm" style="left:6%;top:9%;width:40%;height:82%;font-family: Georgia, serif">
            <template v-if="bookTab === 'inv'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Инвентарь</span><button class="px-2 rounded bg-amber-200/80" @click="editStateList('inv')">✎</button></div>
              <div class="mb-1 text-xs"><button class="w-full text-left" @click="editCap">Рюкзак: {{ invCount() }} / {{ invCap + upgBonus() }} ✎</button><div class="h-2 rounded bg-stone-300 overflow-hidden"><div class="h-2 bg-amber-700" :style="{ width: Math.min(100, invCount() / (invCap + upgBonus()) * 100) + '%' }"></div></div></div>
              <div v-if="wallet().length" class="mb-1 font-bold">Кошелёк: {{ wallet().join(', ') }}</div>
              <div v-if="!rpState.inv || !rpState.inv.length" class="text-stone-500">Пусто</div>
              <ul v-else class="list-disc pl-4 space-y-1"><li v-for="(it, ii) in rpState.inv" :key="'i' + ii">{{ it }} <button class="px-1 text-amber-800" @click="useItem(ii)">▸ использовать</button> <button class="px-1 text-stone-600" @click="toggleNoCount(it)">{{ isNoCount(it) ? 'в рюкзак' : 'не в рюкзак' }}</button> <button class="px-1 text-red-700" @click="dropItem(ii)">✕</button></li></ul>
              <div class="font-bold mt-2 mb-1">Ресурсы</div>
              <div v-for="(b, bi) in bars" :key="'b' + bi" class="mb-2 text-xs">
                <div class="flex justify-between"><span>{{ b.name }}</span><span>{{ b.cur }} / {{ b.max }}</span></div>
                <div class="h-2 rounded bg-stone-300 overflow-hidden"><div class="h-2 bg-sky-700" :style="{ width: Math.min(100, b.cur / b.max * 100) + '%' }"></div></div>
                <div class="flex flex-wrap gap-1 mt-0.5"><button class="px-2 rounded bg-amber-200/80" @click="barSpend(bi)">− потратить</button><button class="px-2 rounded bg-amber-200/80" @click="barRestore(bi)">+ восстановить</button><button class="px-2 rounded bg-amber-200/80" @click="barEdit(bi)">✎</button><button class="px-2 rounded text-red-700" @click="barDel(bi)">✕</button></div>
              </div>
              <button class="px-2 rounded bg-amber-200/80 text-xs" @click="barAdd">＋ ресурс</button>
            </template>
            <template v-else-if="bookTab === 'magic' && rpPrefs.magic">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Магия</span><button class="px-2 rounded bg-amber-200/80" @click="editMagic('skills')">✎ скиллы</button></div>
              <div v-if="!magic.skills.length" class="text-stone-500 mb-1">Активных скиллов нет</div>
              <ul v-else class="list-disc pl-4 mb-2 space-y-1"><li v-for="(sk, ski) in magic.skills" :key="'m' + ski">{{ sk }}</li></ul>
              <div class="text-xs space-y-1">
                <button class="w-full text-left" @click="editMagic('charisma')">Харизма: {{ magic.charisma }}/10 ✎</button>
                <button class="w-full text-left" @click="editMagic('power')">Сила против торговца: {{ magic.power }}/10 ✎</button>
                <button class="w-full text-left" @click="editMagic('fear')">Страх: {{ magic.fear || 'нет' }} ✎</button>
              </div>
            </template>
            <template v-else-if="bookTab === 'upg'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Улучшения</span><button class="px-2 rounded bg-amber-200/80" @click="upgAdd">＋</button></div>
              <div v-if="!upgrades.length" class="text-stone-500">Таблица пуста — добавьте своё улучшение</div>
              <table v-else class="w-full text-xs"><thead><tr class="text-left"><th>Улучшение</th><th>+вес</th><th>Цена</th><th>Ур.</th><th></th></tr></thead><tbody>
                <tr v-for="(u, ui) in upgrades" :key="'u' + ui" class="border-t border-stone-400/40"><td>{{ u.name }} <button class="px-1 text-amber-800" @click="upgEdit(ui)">✎</button> <button class="px-1 text-red-700" @click="upgDel(ui)">✕</button></td><td>+{{ u.bonus }}</td><td>{{ upgCost(u) }} {{ u.currency }}</td><td>{{ u.level }}</td><td><button class="px-2 rounded bg-amber-200/80" @click="upgBuy(ui)">купить</button></td></tr>
              </tbody></table>
              <div class="text-xs mt-1">Бонус к вместимости: +{{ upgBonus() }}. Каждая следующая покупка дорожает примерно на 10%.</div>
            </template>
            <template v-else-if="bookTab === 'taste'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Что мне нравится</span><button class="px-2 rounded bg-amber-200/80" @click="tasteAdd">＋</button></div>
              <div v-if="!taste.length" class="text-stone-500">Пусто. Добавьте, что нравится, например: белые волосы и чёрные чулки</div>
              <ul v-else class="list-disc pl-4 space-y-1"><li v-for="(t, ti) in taste" :key="'t' + ti">{{ t }} <button class="px-1 text-amber-800" @click="tasteEdit(ti)">✎</button> <button class="px-1 text-red-700" @click="tasteDel(ti)">✕</button></li></ul>
            </template>
            <template v-else-if="bookTab === 'quests'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Задания</span><button class="px-2 rounded bg-amber-200/80" @click="editStateList('quests')">✎</button></div>
              <div v-if="!rpState.quests || !rpState.quests.length" class="text-stone-500">Заданий нет</div>
              <ul v-else class="list-disc pl-4 space-y-1"><li v-for="(q, qi) in rpState.quests" :key="'q' + qi">{{ q }}</li></ul>
            </template>
            <template v-else-if="bookTab === 'stats'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Характеристики</span><span class="flex gap-1"><button class="px-2 rounded bg-amber-200/80" @click="refreshStats">↻ обновить</button><button class="px-2 rounded bg-amber-200/80" @click="editStateList('stats')">✎</button></span></div>
              <div v-if="!rpState.stats || !rpState.stats.length" class="text-stone-500">Пока не заданы</div>
              <div v-for="(st, si) in (rpState.stats || [])" :key="'s' + si" class="mb-1">{{ st }}</div>
            </template>
            <template v-else-if="bookTab === 'journal'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Журнал выборов</span><button class="px-2 rounded bg-amber-200/80" @click="editStateList('decisions')">✎</button></div>
              <div v-if="!rpState.decisions || !rpState.decisions.length" class="text-stone-500">Записей нет</div>
              <ol v-else class="list-decimal pl-5 space-y-1"><li v-for="(d, di) in rpState.decisions" :key="'d' + di">{{ d }}</li></ol>
            </template>
            <template v-else-if="bookTab === 'map'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Карта сцены</span><button class="px-2 rounded bg-amber-200/80" @click="editStateList('places')">✎</button></div>
              <div v-if="!rpState.places || !rpState.places.length" class="text-stone-500">Мест пока нет</div>
              <div v-for="(pl, pi) in (rpState.places || [])" :key="'p' + pi" class="mb-1">{{ pl }}</div>
            </template>
            <template v-else-if="bookTab === 'equip'">
              <div class="font-bold mb-1">Экипировка</div>
              <div v-for="[ek, el] in EQUIP_SLOTS" :key="'e' + ek" class="mb-1"><button class="text-left" @click="editEquip(ek, el)">{{ el }}: <span :class="equip[ek] ? '' : 'text-stone-500'">{{ equip[ek] || 'ничего' }}</span> ✎</button></div>
            </template>
            <template v-else-if="bookTab === 'best'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Бестиарий</span><button class="px-2 rounded bg-amber-200/80" @click="editBestiary">✎</button></div>
              <div v-if="!bestiary.length" class="text-stone-500">Пока никого не встречали</div>
              <div v-for="(b, bi) in bestiary" :key="'b' + bi" class="mb-1"><b>{{ b.name }}</b><span v-if="b.note">: {{ b.note }}</span></div>
            </template>
            <template v-else-if="bookTab === 'shop'">
              <div class="flex justify-between items-center mb-1"><span class="font-bold">Магазин</span><button class="px-2 rounded bg-amber-200/80" @click="editShop">✎</button></div>
              <div v-if="!shop.length" class="text-stone-500">Товаров нет</div>
              <div v-for="(g, gi) in shop" :key="'g' + gi" class="mb-1 flex items-center gap-2"><span class="flex-1">{{ g.name }} — {{ g.price }}</span><button class="px-2 rounded bg-amber-800 text-amber-50 text-xs" @click="buyItem(g)">купить</button></div>
            </template>
            <template v-else-if="bookTab === 'notes'">
              <div class="font-bold mb-1">Мои заметки</div>
              <textarea v-model="userNotes" rows="10" class="w-full bg-transparent border border-amber-800/40 rounded p-1 text-sm" placeholder="Ваши планы и мысли для сцены" @input="saveUserNotes"></textarea>
            </template>
            <template v-else>
              <div class="font-bold mb-1">Отношения</div>
              <div v-if="!rpState.links || !rpState.links.length" class="text-stone-500 mb-2">Связей пока нет</div>
              <div v-for="(l, li) in (rpState.links || [])" :key="'l' + li" class="mb-1">{{ l }}</div>
              <div v-if="rpState.moods && rpState.moods.length" class="font-bold mt-2 mb-1">Настроение</div>
              <div v-for="(m, mi) in (rpState.moods || [])" :key="'m' + mi" class="mb-1">{{ m }}</div>
            </template>
          </div>
          <div class="absolute overflow-auto text-stone-800 text-sm" style="left:54%;top:9%;width:40%;height:82%;font-family: Georgia, serif">
            <div class="font-bold mb-1">Сейчас</div>
            <div v-if="rpState.status" class="mb-1">Состояние: {{ rpState.status }}</div>
            <div v-if="rpState.clock" class="mb-1">Время: {{ rpState.clock }}</div>
            <div v-if="rpState.goals" class="mb-1">Цель: {{ rpState.goals }}</div>
            <div v-if="rpState.actor" class="mb-1">Действует: {{ rpState.actor }}</div>
            <div class="mb-1"><button class="text-left" @click="editWeather">Погода: {{ weatherDraft || 'не задана' }} ✎</button></div>
            <div v-if="rpState.present && rpState.present.length" class="mb-1">В сцене: {{ rpState.present.join(', ') }}</div>
          </div>
        </div>
      </div>
    </div>
            <div v-if="fullArt" class="fixed inset-0 z-[120] bg-black/90 flex flex-col items-center justify-center p-3 gap-2" @click="fullArt = null">
              <div class="relative inline-block max-w-full max-h-[80vh]" @click.stop>
                <img :src="fullArt" class="max-w-full max-h-[80vh] object-contain block" />
                <div v-for="(b, bi) in shownBoxes" :key="bi" class="absolute border-2 border-yellow-300 rounded pointer-events-none" :style="{ left: b.x + '%', top: b.y + '%', width: b.w + '%', height: b.h + '%' }">
                  <span class="absolute -top-5 left-0 whitespace-nowrap text-[11px] bg-black/80 text-yellow-200 px-1 rounded">{{ b.tag }}</span>
                </div>
              </div>
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800 text-white" :disabled="busy" @click.stop="locateTags">📍 Где теги?</button>
              <div v-if="boxes.length" class="flex flex-wrap gap-1 justify-center max-w-[90vw]" @click.stop><button v-for="(b, bi) in boxes" :key="'l' + bi" class="px-2 py-0.5 rounded text-[11px]" :class="activeTag === b.tag ? 'bg-yellow-300 text-black' : 'bg-gray-800 text-gray-200'" @click="activeTag = activeTag === b.tag ? null : b.tag">{{ b.tag }}</button></div>
              <p v-if="locateErr" class="text-xs text-amber-300">{{ locateErr }}</p>
            </div>
            <div v-if="comparing" class="chat-pop bg-gray-800 rounded-xl p-3">
              <p class="text-sm font-semibold mb-2">С каким артом сравнить? <button class="float-right text-gray-400" @click="comparing = false">✕</button></p>
              <p v-if="!candidates.length" class="text-xs text-gray-400">Нет лайкнутых или избранных артов-картинок.</p>
              <div class="grid grid-cols-4 gap-2">
                <button v-for="c in candidates" :key="c.id + c.source" class="press rounded-lg overflow-hidden bg-gray-700 aspect-square" @click="compareWith(c)"><img :src="thumb(c)" class="w-full h-full object-cover" loading="lazy" /></button>
              </div>
            </div>
            <div v-if="pending.length" class="chat-pop bg-gray-800 rounded-xl p-3">
              <p class="text-sm font-semibold mb-2">Предложения ИИ — выберите, что применить:</p>
              <label v-for="(a, i) in pending" :key="i" class="flex items-center gap-2 text-sm py-1">
                <input v-model="a.on" type="checkbox" />
                <span>{{ actionLabel(a) }}</span>
              </label>
              <div class="flex gap-2 mt-2">
                <button class="flex-1 py-2 rounded-lg bg-blue-600 text-sm" @click="applyPending">Применить выбранные</button>
                <button class="px-3 py-2 rounded-lg bg-gray-700 text-sm" @click="pending = []">Отмена</button>
              </div>
            </div>
            <div v-for="q in asks" :key="q.tag" class="chat-pop bg-gray-800 rounded-xl p-3">
              <p class="text-sm"><b>Вам нравится тег «{{ q.tag }}»?</b></p>
              <p v-if="q.explain" class="text-xs text-gray-400 mt-1">{{ q.explain }}</p>
              <div class="flex flex-wrap gap-2 mt-2">
                <button v-for="a in answers" :key="a.id" class="px-3 py-1 rounded-full text-sm bg-gray-700" @click="answer(q, a.id)">{{ a.label }}</button>
              </div>
            </div>
            <p v-if="busy" class="text-sm text-gray-400">Думаю…</p>
            <div v-if="error" class="text-sm text-red-300 flex items-center gap-2"><span class="flex-1">⚠ {{ error }}</span><button v-if="failedText" class="px-3 py-1 rounded-lg bg-gray-700 text-white" @click="retryFailed">Повторить</button></div>
          </div>
          <div class="shrink-0 px-4 pb-4 pt-2 border-t border-gray-800">
            <div v-if="ui.rpOnly && hasRole && post" class="flex flex-wrap gap-2 mb-2">
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="continueByArt">🎬 Продолжить по арту</button>
            </div>
            <div v-if="ui.rpOnly && hasRole" class="flex flex-wrap gap-2 mb-2">
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="showScene">🖼 Показать сцену</button>
              <button v-if="ui.rpOnly" class="px-3 py-1 rounded-full text-xs bg-amber-900" @click="bookOpen = true">📖 Книга</button>
            </div>
            <div v-if="hasRole && lastAssistant >= 0 && !ui.rpOnly" class="flex flex-wrap gap-2 mb-2">
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="redoLast">↩︎ Переделать</button>
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="editLast">✎ Править ответ</button>
              <button class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="illustrate">🖼 Иллюстрация</button>
            </div>
            <div v-if="tagSuggest.length" class="mb-2 p-2 rounded-xl bg-gray-800 text-xs">
              <div class="mb-1">Теги, которых не хватает (отметьте нужные):</div>
              <label v-for="tg in tagSuggest" :key="tg.tag" class="inline-flex items-center gap-1 mr-2 mb-1"><input v-model="tg.on" type="checkbox" /> {{ tg.tag }}</label>
              <div><button class="px-3 py-1 rounded-lg bg-pink-600" @click="saveSuggestedTags">Сохранить в заметку к арту</button></div>
            </div>
            <div v-if="searchQ && !ui.rpOnly" class="flex flex-wrap gap-2 mb-2">
              <button class="px-3 py-1 rounded-full text-xs bg-sky-800" @click="openSearch">🔎 Искать: {{ searchQ }}</button>
            </div>
            <div v-if="hints.length && !replaceHints()" class="flex flex-wrap gap-2 mb-2">
              <button v-for="(h, hi) in (replaceHints() ? [] : hints)" :key="'h' + hi" class="px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="send(h)">{{ h }}</button>
            </div>
            <div v-if="authorSuggest.length" class="flex flex-wrap gap-2 mb-2">
              <button v-for="(a, ai) in authorSuggest" :key="'a' + ai" class="px-3 py-1 rounded-full text-xs bg-amber-800" :disabled="busy" @click="followAuthor(a)">⭐ Подписаться: {{ a.replace(/_/g, ' ') }}</button>
            </div>
            <div v-if="ui.rpOnly" class="mb-2 space-y-2">
              <div class="rounded-lg bg-gray-900/60 p-2 space-y-2 max-h-64 overflow-y-auto">
              <button class="w-full flex items-center justify-between px-3 py-1 rounded-lg bg-gray-800 text-xs text-gray-300" @click="toggleRpPanel">🎛 Кнопки РП <span>{{ rpPanelOpen ? '▾' : '▸' }}</span></button>
                <div class="flex flex-wrap gap-2">
                <button class="px-2 py-0.5 rounded-full text-xs bg-emerald-900" :disabled="busy" @click="pickOption('Продолжить')">Продолжить</button>
                <button class="px-2 py-0.5 rounded-full text-xs bg-emerald-900" :disabled="busy" @click="pickOption('Спросить, что делать')">Спросить, что делать</button>
                <button class="px-2 py-0.5 rounded-full text-xs bg-emerald-900" :disabled="busy" @click="pickOption('Промолчать')">Промолчать</button>
              </div>
              </div>
              <div v-show="rpPanelOpen" class="space-y-2">
                <div v-show="rpShown('actor')" class="flex flex-wrap gap-2 items-center">
                  <button v-for="nm in presentNames" :key="'a' + nm" class="px-2 py-0.5 rounded-full text-xs bg-gray-800" :disabled="busy" @click="actorDraft = nm; switchActor()">🔀 {{ nm }}</button>
                  <input v-model="actorDraft" class="bg-black/30 rounded-lg px-2 py-0.5 text-xs flex-1 min-w-0" placeholder="Кто действует: Зайна, Элайна…" @keyup.enter="switchActor" />
                  <button class="px-2 py-0.5 rounded-full text-xs bg-indigo-800" :disabled="busy || !actorDraft.trim()" @click="switchActor">🔀 Переключить</button>
                </div>
                <div v-show="rpShown('msg')" class="flex flex-wrap gap-2">
                  <button class="px-2 py-0.5 rounded-full text-xs bg-gray-800" :disabled="busy" @click="sceneSummary">📋 Итог сцены</button>
                  <button class="px-2 py-0.5 rounded-full text-xs bg-red-900" :disabled="busy" @click="startCombat">⚔ Бой по раундам</button>
                  <button class="px-2 py-0.5 rounded-full text-xs bg-red-900" :disabled="busy" @click="nextRound">⚔ Следующий раунд</button>
                  <button class="px-2 py-0.5 rounded-full text-xs bg-gray-800" :disabled="busy" @click="rumor">👂 Слух</button>
                  <button v-if="rpPrefs.ext.tick" class="px-2 py-0.5 rounded-full text-xs bg-gray-800" :disabled="busy" @click="worldTick">⏳ Мир живёт</button>
                  <template v-if="hasRole">
                    <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="sceneTimeline">📜 Что было</button>
                    <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="anotherVariant">🔁 Другой вариант</button>
                    <template v-if="lastAssistant >= 0">
                      <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="redoLast">↩︎ Переделать</button>
                      <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="editLast">✎ Править ответ</button>
                      <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="illustrate">🖼 Иллюстрация</button>
                    </template>
                  </template>
                  <button v-if="searchQ" class="px-3 py-1 rounded-full bg-sky-800" @click="openSearch">🔎 Искать: {{ searchQ }}</button>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <button class="px-3 py-1 rounded-full bg-gray-800" @click="rpEdit = !rpEdit">{{ rpEdit ? '✔ Готово' : '✎ Скрыть или показать кнопки' }}</button>
                </div>
                <div v-if="rpEdit" class="flex flex-wrap gap-2 text-xs bg-gray-900 rounded-lg p-2">
                  <button v-for="g in rpGroups" :key="g.id" class="px-3 py-1 rounded-full" :class="rpShown(g.id) ? 'bg-gray-700' : 'bg-gray-900 text-gray-500 line-through'" @click="toggleRpGroup(g.id)">{{ rpShown(g.id) ? '✕ ' : '+ ' }}{{ g.label }}</button>
                </div>
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="px-2 py-1 rounded bg-gray-800">❤ {{ rel }}/100</span>
                <span v-if="rpState.clock" class="px-2 py-1 rounded bg-gray-800">🕰 {{ rpState.clock }}</span>
                <span v-if="rpState.goals" class="px-2 py-1 rounded bg-gray-800">🎯 {{ rpState.goals }}</span>
                                <span v-if="rpState.warn && rpState.warn.length" class="px-2 py-1 rounded bg-amber-900">⚠ {{ rpState.warn.join(' · ') }}</span>
                <button class="px-2 py-1 rounded bg-gray-800" @click="editStateList('places')">🗺 править</button>
                <button class="px-2 py-1 rounded bg-gray-800" @click="editStateList('decisions')">📓 править журнал</button>
                <button class="px-2 py-1 rounded bg-gray-800" @click="showTimeline">📅 Таймлайн</button>
                <span v-if="rpState.places && rpState.places.length" class="px-2 py-1 rounded bg-gray-800">🗺 {{ rpState.places.join(' · ') }}</span>
                <span v-if="rpState.links && rpState.links.length" class="px-2 py-1 rounded bg-gray-800">🔗 {{ rpState.links.join(' · ') }}</span>
                <span v-if="rpState.moods && rpState.moods.length" class="px-2 py-1 rounded bg-gray-800">🙂 {{ rpState.moods.join(' · ') }}</span>
                <span v-if="rpState.actor" class="px-2 py-1 rounded bg-indigo-900">🔀 {{ rpState.actor }}</span>
                <span v-if="rpState.stats && rpState.stats.length" class="px-2 py-1 rounded bg-gray-800" :title="rpState.stats.join('\n')" @click="statsOpen = !statsOpen">📊 {{ statsOpen ? rpState.stats.join(' · ') : 'параметры (' + rpState.stats.length + ')' }}</span>
                <span v-if="rpState.present && rpState.present.length" class="px-2 py-1 rounded bg-gray-800">👥 {{ rpState.present.join(' · ') }}</span>
                <span v-if="rpState.status || rpState.inv.length" class="px-2 py-1 rounded bg-gray-800">🎒 {{ rpState.status || '—' }}<span v-if="rpState.inv.length"> · {{ rpState.inv.join(', ') }}</span></span>
                <select :value="rpLen" class="bg-gray-800 rounded px-2 py-1" @change="setLen($event.target.value)">
                  <option v-for="l in rpLens" :key="l.id" :value="l.id">{{ l.label }}</option>
                </select>
                <button class="px-3 py-1 rounded-full bg-indigo-800" :disabled="busy" v-show="rpShown('d20')" @click="rollDice">🎲 d20</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" v-show="rpShown('scen')" @click="scenOpen = !scenOpen">🎬 Сценарии</button>
              </div>
              <div v-if="rpPrefs.locations.length" class="flex flex-wrap gap-2 text-xs"><button v-for="l in rpPrefs.locations" :key="l" class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" @click="goLocation(l)">📍 {{ l }}</button></div>
              <div class="flex flex-wrap gap-2 text-xs items-center">
                <span class="text-gray-400">В сцене реплик: {{ sceneReplies }}</span>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="chronBusy || busy" v-show="rpShown('chron')" @click="writeChapter('chapter')">{{ chronBusy ? 'Пишу…' : '📖 Глава летописи' }}</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="chronBusy || busy" v-show="rpShown('chron')" @click="writeChapter('diary')">📔 Запись в дневник</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" v-show="rpShown('chron')" @click="chronOpen = !chronOpen">Летопись ({{ chronicle.length }})</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy || dictBusy" v-show="rpShown('dict')" @click="updateDict">📚 Словарь</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('recap')" @click="recap">📜 Перескажи</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="chronBusy || busy" v-show="rpShown('turn')" @click="turningPoint">⚑ Поворот</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('stuck')" @click="stuck">🧭 Тупик</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('hook')" @click="hook">🪝 Крючок</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('tone')" @click="tone('мрачнее')">🌑 мрачнее</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('tone')" @click="tone('светлее')">🌤 светлее</button>
                <button v-for="r in reactions" :key="r" class="px-2 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('react')" @click="react(r)">{{ r }}</button>
                <button v-for="s in sounds" :key="s" class="px-2 py-1 rounded-full bg-gray-900" v-show="rpShown('sound')" @click="addSound(s)">{{ s }}</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('game')" @click="game('riddle')">🧩 Загадка</button>
                <button class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('game')" @click="game('guess')">🕵 Угадай персонажа</button>
              </div>
              <div v-if="chronOpen" class="space-y-2">
                <div v-for="c in sortedChronicle" :key="c.id" class="text-xs bg-gray-900 rounded p-2 whitespace-pre-wrap"><div class="flex justify-between text-gray-400"><span>{{ c.kind === 'diary' ? '📔 Дневник' : '📖 Глава' }}</span><span class="flex gap-2"><button @click="starChapter(c)">{{ c.star ? '★' : '☆' }}</button><button class="text-red-400" @click="dropChapter(c)">✕</button></span></div>{{ c.text }}</div>
                <p v-if="!chronicle.length" class="text-xs text-gray-500">Пока пусто. Нажмите «📖 Глава летописи» после нескольких реплик.</p>
              </div>
              <div v-if="rpNote" class="text-xs bg-amber-900 rounded p-2 flex items-start gap-2"><span class="flex-1">📜 {{ rpNote }}</span><button class="px-1" @click="dismissNote">✕</button></div>
              <div class="flex flex-wrap gap-2 text-xs items-center">
                <button class="px-3 py-1 rounded-full bg-gray-800" v-show="rpShown('save')" @click="savePoint">💾 Точка</button>
                <button v-for="p in savePoints" :key="p.id" class="px-2 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('save')" @click="restorePoint(p)">↩ {{ p.label }}</button>
                <button v-if="savePoints.length" class="px-2 py-1 rounded-full bg-gray-900 text-red-400" v-show="rpShown('save')" @click="dropPoint(savePoints[savePoints.length - 1])">✕ последнюю точку</button>
                <button v-if="post" class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('art')" @click="seeArt">👁 Вид персонажа</button>
              </div>
              <div class="flex flex-wrap gap-2 text-xs">
                <button v-for="c in timeChips" :key="c.id" class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('time')" @click="timeTap(c)">{{ c.label }}</button>
              </div>
              <div class="flex flex-wrap gap-2 text-xs">
                <button v-for="c in sceneChips" :key="c.id" class="px-3 py-1 rounded-full bg-gray-800" :disabled="busy" v-show="rpShown('scene')" @click="sceneTap(c)">{{ c.label }}</button>
              </div>
              <div v-if="scenOpen" class="space-y-1">
                <div v-for="s in scenList" :key="s.id" class="flex items-center gap-2 text-xs bg-gray-900 rounded p-2">
                  <button class="flex-1 text-left" :disabled="busy" @click="startScenario(s)"><b>{{ s.title }}</b><span v-if="s.desc" class="text-gray-400"> — {{ s.desc }}</span></button>
                  <button v-if="!s.id.startsWith('b-')" class="text-red-400 px-1" @click="removeScenario(s)">✕</button>
                </div>
                <p class="text-xs text-gray-500">Попросите ИИ: «создай сценарий ...», и он добавит его в этот список.</p>
              </div>
              </div>
            </div>
            <div class="text-[11px] mb-1 flex flex-wrap gap-2" :class="cfg.dailyLimit && usage.today.req >= cfg.dailyLimit * 0.8 ? 'text-amber-300' : 'text-gray-500'">
              <span>Сегодня запросов: {{ usage.today.req }}{{ cfg.dailyLimit ? ' из ' + cfg.dailyLimit : '' }}</span>
              <span v-if="cfg.dailyLimit && usage.today.req >= cfg.dailyLimit * 0.8">— почти лимит</span>
              <span v-if="draft.length > 200">— длинный запрос, ответ займёт больше времени и лимита</span>
            </div>
            <div v-if="cfg.backup && cfg.backup.key && messages.length && !busy" class="mb-2"><button class="px-3 py-1 rounded-full text-xs bg-gray-800" @click="compareLast">⚖ Сравнить с запасным ИИ</button></div>
            <div v-if="options.length" class="flex flex-wrap gap-2 mb-2">
              <button v-for="(o, oi) in options" :key="'o' + oi" class="px-3 py-1 rounded-full text-xs bg-emerald-800" :disabled="busy" @click="pickOption(o)">➡ {{ o }}</button>
            </div>
            <template v-if="show('tiles')"><button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="tiles = true">🎴 Подборка</button></template>
            <template v-if="show('compare')"><button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="openCompare">⚖️ Сравнить с…</button></template>
            <template v-if="show('describe')"><button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="describeArt">👁 Что на арте?</button></template>
            <template v-if="show('quick')"><span v-for="(q, qi) in quick" :key="'q' + qi" class="mb-2 mr-2 inline-flex items-center rounded-full text-xs bg-indigo-900/70">
              <button class="px-3 py-1" :disabled="busy || quickEdit" @click="send(q)">💬 {{ q.length > 22 ? q.slice(0, 22) + '…' : q }}</button>
              <button v-if="quickEdit" class="pr-2 text-red-300" @click="dropQuick(qi)">✕</button>
            </span>
            <button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" @click="addQuick">＋ Быстрый ответ</button>
            <button v-if="quick.length" class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" @click="quickEdit = !quickEdit">{{ quickEdit ? 'Готово' : '✎ Убрать' }}</button></template>
            <button v-if="ui.rpOnly && hasRole" class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-amber-800" :disabled="busy" @click="newScene">🎬 Новая сцена</button>
            <label v-if="show('vision')" class="mb-2 mr-2 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-gray-800"><input type="checkbox" :checked="cfg.vision" @change="toggleVision" /> Видит арт</label>
            <label v-if="show('vision')" class="mb-2 mr-2 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-gray-800"><input type="checkbox" :checked="eco" @change="toggleEco" /> Экономия</label>
            <button v-if="show('vision') && post" class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="suggestTags">🏷 Теги от ИИ</button>
            <button v-if="show('vision') && post" class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="describeArt">👁 Что тут?</button>
            <label v-if="show('talk')" class="mb-2 mr-2 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-gray-800"><input type="checkbox" :checked="talk" @change="toggleTalk" /> Поговорить</label>
            <template v-if="show('taste')"><button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="analyzeTaste">🧭 Разбери мой вкус</button></template>
            <template v-if="show('marks')"><button class="mb-2 mr-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="openMarks">🖍️ Отметить на арте</button></template>
            <template v-if="show('tagsAsk')"><button class="mb-2 px-3 py-1 rounded-full text-xs bg-gray-800" :disabled="busy" @click="askAboutTags">❓ Спросить про теги</button></template>
            <div class="flex gap-2" :style="full ? 'margin-bottom: 28px' : ''">
              <button v-if="show('attach')" class="px-3 rounded-xl bg-gray-800" title="Прикрепить фото" @click="$refs.photo.click()">📎</button>
              <input ref="photo" type="file" accept="image/*" class="hidden" @change="attachPhoto" />
              <input v-model="draft" class="flex-1 bg-gray-800 rounded-xl px-3 py-2 text-sm" :placeholder="talk ? 'Поговорим…' : 'Скажите ИИ…'" @keyup.enter="send(draft)" />
              <button class="px-4 rounded-xl bg-blue-600" :disabled="busy || !draft.trim()" @click="send(draft)">➤</button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { profileKey } from '../services/profileKey.js';
import AiTiles from './AiTiles.vue';
import { CONFIG_TYPES, applyConfigActions, describeConfigAction, describeRegistry } from '../services/aiSettings.js';
import { pickTagsToAsk, markAsked } from '../services/askedTags.js';
import StorageService from '../services/StorageService';
import RecommendationSystem from '../services/RecommendationSystem';
import { useSettingsStore } from '../stores/settings';
import { useInteractionsStore } from '../stores/interactions';
import httpFetch from '../services/httpClient';
import { setChangeSource } from '../services/changeLog';
import { postKey } from '../services/postKey';
import { previewUrl, loadSmallImage, compareCandidates } from '../services/aiTaste';
import { loadPostFrames } from '../services/mediaFrames';
import { mediaKind } from '../services/mediaKinds';
import { addLoved, removeLoved, loadLoved, clearLovedWithBackup, restoreLovedFromBackup } from '../services/lovedArts';
import { COMMAND_ROUTES, DANGER_COMMANDS } from '../services/aiSettings';
import { setNoveltyId, setCustom } from '../services/feedNovelty';
import { setUiVersion } from '../services/uiVersion';
import { setTranslateEnabled } from '../services/tagTranslate';
import { getPostNote, setPostNote } from '../services/postNotes.js';
import { addDiary } from '../services/aiDiary.js';
import { animFull } from '../services/animMode.js';
import { isEco, setEco } from '../services/aiEco.js';
import { setPendingSearch } from '../services/searchSession.js';
const NEEDS_APP = /настро|включи|выключи|отключи|правил|открой|перейд|экран|режим|тег|скрой|скрыв|блок|чаще|реже|не показ|нрав|удали|забудь|добав|измен|постав|убери|лент|новизн|жест|меню|рейтинг|автор|любим|похож|сравн|подбор/i;
import AiChainEditor from './AiChainEditor.vue';
import { checkReply, compareAnswers } from '../services/aiChecks';
import { saveDict, addDictLines, DICT_SYSTEM, cardCheckAt, setCardCheckAt } from '../services/rpExtras';
import { loadMagic, saveMagic } from '../services/rpExtras';
import { loadUpgrades, saveUpgrades, upgradeCost, itemBase, itemQty, takeFromInv, loadNoCount, saveNoCount, loadBars, saveBars, applyBarOps, loadTaste, saveTaste, addLearnedMe, saveOpinion } from '../services/rpExtras';
import { loadWeather, saveWeather, addLike, loadEquip, saveEquip, loadBestiary, saveBestiary, loadShop, saveShop, loadPinned, savePinned, EQUIP_SLOTS, loadRel, saveRel, loadRpLen, saveRpLen, RP_LENGTHS, rollD20, SCENE_CHIPS, sceneMessage, allScenarios, saveScenario, deleteScenario, parseRpExtras, loadRpState, saveRpState, loadRpPrefs, saveRpPrefs, loadChronicle, addChapter, removeChapter, toggleStar, loadRpHidden, saveRpHidden, RP_BUTTON_GROUPS, CHRONICLE_SYSTEM, DIARY_SYSTEM, addChoice, GAME_PROMPTS, loadSavePoints, addSavePoint, removeSavePoint, loadRpNote, saveRpNote, TIME_CHIPS, timeMessage } from '../services/rpExtras';
import bookBg from '../assets/rp-book.jpg';
import { addWish, removeWish, loadWishes } from '../services/aiWishes';
import { clearLikedTaste, likedTasteText } from '../services/likedTaste';
import { strikeInBackground } from '../services/quickStrike';
import { callAi, loadRules, loadAiConfig, saveAiConfig, AI_PROVIDERS, ASK_ANSWERS, askAi, parseAiReply, applyAiActions, describeMarks, loadNotes, saveNotes, addNotes, addRules, tasteSummary, readUsage, usageTotals, loadChat, saveChat, clearChat, loadQuick, saveQuick, fetchShowArts, getVia } from '../services/aiAssistant';
import { loadArchive, saveAndStartNew, openArchived } from '../services/aiArchive';
import { loadUi, isHidden, buildRole, saveScene, loadScene } from '../services/aiUi';
import { toggleFavoriteArtist } from '../services/tagActions.js';

/** True when two texts share most of their words (a rough repeat check). */
function similar(a, b) {
  const A = new Set(String(a || '').toLowerCase().split(/\W+/).filter(w => w.length > 2));
  const B = new Set(String(b || '').toLowerCase().split(/\W+/).filter(w => w.length > 2));
  if (!A.size || !B.size) return false;
  let n = 0; for (const w of B) if (A.has(w)) n++;
  return n / Math.min(A.size, B.size) > 0.7;
}

const loadCfg = () => {
  try { return { provider: 'openai', key: '', model: '', url: '', ...(loadAiConfig() || {}) }; } catch { return { provider: 'openai', key: '', model: '', url: '' }; }
};

export default {
  name: 'AiAssistantSheet',
  components: { AiTiles, AiChainEditor },
  props: { post: { type: Object, default: null }, mode: { type: String, default: 'chat' }, preset: { type: String, default: '' }, full: { type: Boolean, default: false } },
  emits: ['close'],
  data() {
    const cfg = loadCfg();
    return { chatMenu: false, statsOpen: false, actorDraft: '', bookOpen: false, bookBg, EQUIP_SLOTS, weatherDraft: loadWeather(), magic: loadMagic(), upgrades: loadUpgrades(), nocount: loadNoCount(), bars: loadBars(), taste: loadTaste(), dislikeWhy: '', bookTab: 'quests', bookTabs: [{ id: 'inv', label: 'Инвентарь' }, { id: 'taste', label: 'Вкус' }, { id: 'upg', label: 'Улучшения' }, { id: 'quests', label: 'Задания' }, { id: 'stats', label: 'Характеристики' }, { id: 'magic', label: 'Магия' }, { id: 'rel', label: 'Отношения' }, { id: 'journal', label: 'Журнал' }, { id: 'map', label: 'Карта' }, { id: 'equip', label: 'Экипировка' }, { id: 'best', label: 'Бестиарий' }, { id: 'shop', label: 'Магазин' }, { id: 'notes', label: 'Заметки' }],
      equip: loadEquip(), bestiary: loadBestiary(), shop: loadShop(), pinned: loadPinned(),
      invCap: (() => { try { return Number(localStorage.getItem('booru-ai-rp-invcap')) || 100; } catch { return 100; } })(),
      userNotes: (() => { try { return localStorage.getItem('booru-ai-rp-usernotes') || ''; } catch { return ''; } })(), archived: [], authorSuggest: [], fullArt: null, boxes: [], activeTag: null, locateErr: '', tiles: false, cfg, backupCfg: { provider: 'openai', key: '', model: '', url: '', ...(cfg.backup || {}) }, setup: this.mode === 'chat' && !cfg.key, messages: loadChat(), asks: [], ui: loadUi(), options: [], hints: [], searchQ: '', typing: null, tagSuggest: [], eco: isEco(), quick: loadQuick(), quickEdit: false, talk: (() => { try { return localStorage.getItem('booru-ai-talk') === 'on'; } catch { return false; } })(), draft: '', busy: false, error: '', notice: '', picked: [], comparing: false, candidates: [], notes: loadNotes(), loved: loadLoved(), usage: usageTotals(readUsage()), noteDraft: '', pending: [], tool: 'pen', drawing: null, marking: false, marks: [], markVal: 1, markNote: '', imgUrl: '', imgError: '', imgData: '', providers: AI_PROVIDERS, answers: ASK_ANSWERS, rel: loadRel(), rpLen: loadRpLen(), rpLens: RP_LENGTHS, sceneChips: SCENE_CHIPS, reactions: ['😂 смех', '😠 злость', '😢 грусть', '😳 смущение'], sounds: ['[шёпот]', '[смех]', '[крик]', '[вздох]'], lastUserAt: Date.now(), rpHidden: loadRpHidden(), rpEdit: false, rpGroups: RP_BUTTON_GROUPS, rpPanelOpen: (() => { try { return localStorage.getItem(profileKey('booru-ai-rp-panel')) !== '0'; } catch { return true; } })(), failedText: '', idleTimer: null, dictBusy: false, rpPrefs: loadRpPrefs(), chronicle: loadChronicle(), chronOpen: false, chronBusy: false, rpState: loadRpState(), rpNote: loadRpNote(), savePoints: loadSavePoints(), timeChips: TIME_CHIPS, scenOpen: false, scenList: allScenarios() };
  },
  computed: {
    presentNames() {
      const fromCast = (this.rpPrefs.cast || []).map(x => String(x).split(':')[0].trim()).filter(Boolean);
      return [...new Set([...(this.rpState.present || []), ...fromCast])].filter(Boolean).slice(0, 30);
    },
    sortedChronicle() { return [...this.chronicle].sort((a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0)); },
    sceneReplies() {
      let n = 0;
      for (let i = this.messages.length - 1; i >= 0; i--) {
        const t = String(this.messages[i].text || '');
        if (/^(Время и место сменились|Прошло время|Начинаем сценарий)/.test(t)) break;
        if (this.messages[i].role === 'user') n++;
      }
      return n;
    },
    shownBoxes() { return this.activeTag ? this.boxes.filter(b => b.tag === this.activeTag) : this.boxes; },
    hasRole() { return !!buildRole(this.ui); },
    lastAssistant() { for (let i = this.messages.length - 1; i >= 0; i--) if (this.messages[i].role === 'assistant') return i; return -1; },
    taps() { return this.marks.filter(m => !m.pts); },
    strokes() { return this.marks.filter(m => m.pts); },
    title() { return this.mode === 'dislike' ? '👎 Не нравится' : this.mode === 'love' ? '🔥 Очень нравится' : this.mode === 'strike' ? '✏️ Быстрое зачеркивание' : '🤖 ИИ-помощник'; },
    tags() {
      const p = this.post || {};
      const list = s => String(s || '').split(/\s+/).filter(Boolean);
      return [...list(p.tag_string_artist), ...list(p.tag_string_character), ...list(p.tag_string_copyright), ...list(p.tag_string_general || p.tag_string)].slice(0, 60);
    },
  },
  watch: {
    messages: { deep: true, handler() { this.toBottom(); } },
    asks() { this.toBottom(); },
    pending() { this.toBottom(); },
    busy() { this.toBottom(); },
    marking() { this.toBottom(); },
    setup() { this.toBottom(); },
  },
  beforeUnmount() { if (this.idleTimer) clearInterval(this.idleTimer); },
  mounted() {
    if (this.mode === 'strike') this.openMarks();
    this.idleTimer = setInterval(() => this.idleTick(), 60000);
    this.cardCheckTick();
    this.archived = loadArchive();
    // Quick reply options survive leaving and reopening the chat, while they are still the last thing said
    { const li = this.lastAssistant; if (li >= 0 && li === this.messages.length - 1 && !this.eco && buildRole(this.ui) && Array.isArray(this.messages[li].options)) this.options = this.messages[li].options; }
    this.toBottom(); setTimeout(() => this.toBottom(), 350); if (this.preset && this.cfg.key) this.send(this.preset, '', '', /^Сделай отчёт за неделю/.test(this.preset) ? { diary: true } : {}); },
  methods: {
    toBottom() { this.$nextTick(() => { const el = this.$refs.log; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }); },
    refreshUsage() { this.usage = usageTotals(readUsage()); },
    onProvider() { this.cfg.model = ''; this.cfg.url = ''; },
    saveCfg() {
      try { saveAiConfig(this.cfg); } catch { /* ignore */ }
      this.setup = !this.cfg.key;
      this.refreshUsage();
      this.notice = this.cfg.key ? 'Сохранено.' : '';
    },
    toggle(t) { this.picked = this.picked.includes(t) ? this.picked.filter(x => x !== t) : [...this.picked, t]; },
    async commit(actions) {
      const settings = useSettingsStore();
      const prefs = (await StorageService.getPreferences()) || {};
      const wishActs = actions.filter(a => a.type === 'wish' || a.type === 'unwish');
      const tagActions = actions.filter(a => !CONFIG_TYPES.includes(a.type) && a.type !== 'wish' && a.type !== 'unwish');
      const cfgActions = actions.filter(a => CONFIG_TYPES.includes(a.type));
      const res = applyAiActions(prefs, tagActions, settings.blacklistTags);
      for (const a of wishActs) {
        const what = a.tag.replace(/_/g, ' ');
        if (a.type === 'unwish') { removeWish(what); res.summary.push(`пожелание «${what}» убрано`); continue; }
        const r = await addWish(what);
        res.summary.push(r.ok ? `пожелание «${what}»: учту в ленте${r.tags ? ' → ' + r.tags : ''}` : `пожелание «${what}» не вышло: ${r.error}`);
      }
      if (cfgActions.length) {
        const c = applyConfigActions(cfgActions, prefs.tagRules);
        Object.assign(res.prefs, c.prefsPatch);
        if (Object.keys(c.settingsPatch).length) { settings.$patch(c.settingsPatch); settings.saveSettings(); }
        RecommendationSystem.loadTagRules().catch(() => {});
        res.summary.push(...c.summary);
        this.runCommands(c.commands || []);
      }
      setChangeSource('ИИ');
      await StorageService.storePreferences(res.prefs);
      res.blacklist.forEach(t => settings.addBlacklistTag(t));
      for (const t of res.unblock || []) { const i = settings.blacklistTags.indexOf(t); if (i >= 0) settings.removeBlacklistTag(i); }
      if (res.clearLoved) { clearLovedWithBackup(); this.loved = loadLoved(); }
      if (res.restoreLoved) { restoreLovedFromBackup(); this.loved = loadLoved(); }
      if (res.lovePost && this.post) {
        addLoved(this.post, this.lastUserText());
        this.loved = loadLoved();
        const store = useInteractionsStore();
        store.logInteraction({ postId: this.post.id, type: 'like', value: 1, metadata: { post: this.post } });
        // The post object is shared with the feed on purpose, so the heart shows there too
        // eslint-disable-next-line vue/no-mutating-props
        this.post.liked = true;
      }
      if (res.ratePost && this.post) {
        const store = useInteractionsStore();
        const type = res.ratePost > 0 ? 'like' : 'dislike';
        store.logInteraction({ postId: this.post.id, type, value: 1, metadata: { post: this.post } });
        // eslint-disable-next-line vue/no-mutating-props -- same shared post object as above
        this.post[type === 'like' ? 'liked' : 'disliked'] = true;
        if (type === 'dislike' && settings.dislikeAutoAdvance) setTimeout(() => window.dispatchEvent(new CustomEvent('booru-advance')), 220);
      }
      RecommendationSystem.updateUserProfile().catch(() => {});
      return res.summary;
    },
    fmt(n) { return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n); },
    addNote() {
      if (addNotes([this.noteDraft]).length) this.notes = loadNotes();
      this.noteDraft = '';
    },
    lastUserText() { const m = [...this.messages].reverse().find(x => x.role === 'user'); return m ? String(m.text).slice(0, 120) : ''; },
    delLoved(key) { removeLoved(key); this.loved = loadLoved(); },
    delNote(i) { this.notes = this.notes.filter((_, k) => k !== i); saveNotes(this.notes); },
    // App commands from the AI (screens, modes, actions on the open art)
    runCommands(commands) {
      const settings = useSettingsStore();
      const POST = { postDownload: 'post-download-request', postFavorite: 'post-favorite-request', postLike: 'post-like-request', postDislike: 'post-dislike-request', postLater: 'post-later-request', postHideAuthor: 'post-hide-author-request' };
      for (const c of commands) {
        if (c.danger) {
          if (!window.confirm(`ИИ хочет: ${DANGER_COMMANDS[c.name]}. Выполнить?`)) continue;
          if (c.name === 'clearHistory') StorageService.clearHistory();
          else RecommendationSystem.resetRecommendations();
          continue;
        }
        if (c.name === 'navigate') { this.$emit('close'); this.$router.push(COMMAND_ROUTES[c.value][0]); }
        else if (c.name === 'novelty') setNoveltyId(c.value);
        else if (c.name === 'noveltyCustom') { setCustom(c.value[0], c.value[1]); setNoveltyId('custom'); }
        else if (c.name === 'uiVersion') setUiVersion(c.value);
        else if (c.name === 'translateTags') setTranslateEnabled(c.value);
        else if (c.name === 'gesture') { settings.gestureActions = { ...(settings.gestureActions || {}), [c.key]: c.value }; settings.saveSettings(); }
        else if (POST[c.name] && this.post) window.dispatchEvent(new CustomEvent('boorufork-post-action', { detail: { name: POST[c.name], post: this.post } }));
      }
    },
    actionLabel(a) {
      if (CONFIG_TYPES.includes(a.type)) return describeConfigAction(a);
      const t = { more: '🔥 очень нравится', like: '👍 нравится', dislike: '👎 не нравится', block: '🚫 блок', favoriteArtist: '⭐ любимый автор', forget: '🧹 убрать из списков', unblock: '♻️ убрать из чёрного списка' }[a.type] || a.type;
      return `${String(a.tag).replace(/_/g, ' ')} — ${t}`;
    },
    async applyPending() {
      const chosen = this.pending.filter(a => a.on).map(a => { const rest = { ...a }; delete rest.on; return rest; });
      this.pending = [];
      if (!chosen.length) return;
      const done = await this.commit(chosen);
      this.messages.push({ role: 'assistant', text: `✅ ${done.join('; ')}` });
    },
    async analyzeTaste() {
      if (this.busy) return;
      const prefs = (await StorageService.getPreferences()) || {};
      let top = [];
      try { top = await StorageService.getMostInteractedTags(25); } catch { /* none yet */ }
      await this.send(`Разбери мой вкус и предложи, что поправить в списках тегов и авторов (что добавить в «нравится», что убрать, что скрыть). Вот мои данные:\n${tasteSummary(prefs, top)}`, '', '🧭 Разбери мой вкус', { suggestOnly: true });
    },
    async applyPicked() {
      this.busy = true;
      try {
        const type = this.mode === 'dislike' ? 'dislike' : 'more';
        const actions = this.picked.map(tag => ({ type, tag }));
        actions.push({ type: 'ratePost', tag: '', value: this.mode === 'dislike' ? -1 : 1 });
        if (this.mode === 'love') addLike(this.post ? (this.post.tags || '').slice(0, 160) : '', this.picked.length ? 'понравилось: ' + this.picked.join(', ') : '');
        if (this.mode === 'dislike' && this.dislikeWhy.trim()) addLike(this.post ? (this.post.tags || '').slice(0, 160) : '', 'не понравилось: ' + this.dislikeWhy.trim().slice(0, 200));
        await this.commit(actions);
        this.$emit('close');
      } finally { this.busy = false; }
    },
    async loadPostImage() {
      if (this.imgData) return this.imgData;
      const src = this.post && (this.post.sample_url || this.post.large_file_url || this.post.file_url || this.post.preview_file_url);
      if (!src) throw new Error('нет картинки');
      const blob = await (await httpFetch(src, { timeoutMs: 30000 })).blob();
      const bmp = await createImageBitmap(blob);
      const k = Math.min(1, 768 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      this.imgData = c.toDataURL('image/jpeg', 0.8);
      return this.imgData;
    },
    async openMarks() {
      this.marking = true;
      if (this.imgUrl || !this.post) return;
      try { this.imgUrl = await this.loadPostImage(); } catch { this.imgError = 'Не удалось загрузить арт (возможно, это видео или GIF).'; }
    },
    thumb(p) { return previewUrl(p); },
    async openCompare() {
      this.comparing = true;
      try {
        const likes = await StorageService.getInteractions('like');
        let favs = [];
        try { favs = await StorageService.getInteractions('favorite'); } catch { /* none */ }
        this.candidates = compareCandidates(likes, favs, this.post ? postKey(this.post) : '');
      } catch { this.candidates = []; }
    },
    async compareWith(other) {
      this.comparing = false;
      if (this.busy) return;
      try {
        const first = await this.loadPostImage();
        const second = await loadSmallImage(previewUrl(other), 768);
        await this.send('Сравни два арта. Первая картинка — открытый сейчас арт, вторая — выбранный мной для сравнения. Чем они отличаются по содержанию и по стилю рисунка, что у них общего и какой из них мне скорее понравится?', [first, second], '⚖️ Сравнить с другим артом');
      } catch { this.error = 'Не удалось загрузить картинки для сравнения (возможно, это видео или GIF).'; }
    },
    toggleVision(e) {
      this.cfg.vision = e.target.checked;
      try { saveAiConfig(this.cfg); } catch { /* ignore */ }
    },
    show(id) { if (this.ui.rpOnly && id !== 'quick' && id !== 'attach') return false; return !isHidden(this.ui, id); },
    redoLast() {
      const i = this.lastAssistant;
      if (i < 0 || this.busy) return;
      const u = this.messages.slice(0, i).reverse().find(m => m.role === 'user');
      this.messages = this.messages.slice(0, i - 1);
      if (u) this.send(u.text, '', u.shown || '');
    },
    editLast() {
      const i = this.lastAssistant;
      if (i < 0 || this.busy) return;
      const t = window.prompt('Править ответ ИИ:', this.messages[i].text);
      if (t !== null && t.trim()) { this.messages[i] = { ...this.messages[i], text: t.trim() }; saveChat(this.messages); }
    },
    illustrate() { this.send('Покажи иллюстрацию или гиф к текущей сцене.'); },
    openSearch() { setPendingSearch(this.searchQ.split(' ')); this.$emit('close'); this.$router.push({ name: 'TagSearch' }); },
    newScene() { this.wipeChat(); saveScene(''); this.options = []; },
    addQuick() {
      const t = (this.draft.trim() || window.prompt('Текст быстрого ответа:') || '').trim();
      if (!t) return;
      this.quick = [...this.quick.filter(x => x !== t), t.slice(0, 200)]; saveQuick(this.quick); this.draft = '';
    },
    dropQuick(i) { this.quick = this.quick.filter((_, k) => k !== i); saveQuick(this.quick); if (!this.quick.length) this.quickEdit = false; },
    isVideoArt(a) { return /\.(mp4|webm)(\?|$)/i.test(String(a.file_url || '')); },
    typeLast() {
      clearInterval(this._typeTimer); this.typing = null;
      if (!animFull()) return;
      try { if (localStorage.getItem(profileKey('booru-ai-typing')) === '0') return; } catch { /* ignore */ }
      const i = this.messages.length - 1; const m = this.messages[i];
      const full = String((m && (m.shown || m.text)) || '');
      if (full.length < 20) return;
      const step = Math.max(2, Math.ceil(full.length / 90));
      this.typing = { i, n: 0 };
      this._typeTimer = setInterval(() => {
        if (!this.typing) { clearInterval(this._typeTimer); return; }
        this.typing.n += step;
        if (this.typing.n >= full.length) { clearInterval(this._typeTimer); this.typing = null; }
        this.toBottom();
      }, 30);
    },
    toggleEco(e) { this.eco = e.target.checked; setEco(this.eco); },
    // Tapping a suggested reply puts it into the text box, so it can be edited before sending
    replaceHints() { try { return localStorage.getItem(profileKey('booru-ai-replace-hints')) === '1'; } catch { return false; } },
    async followAuthor(name) {
      try {
        const prefs = (await StorageService.getPreferences()) || {};
        const have = (prefs.favoriteArtists || []).includes(name);
        if (!have) { const res = toggleFavoriteArtist(prefs, name); await StorageService.storePreferences({ favoriteArtists: res.favoriteArtists }); }
        this.authorSuggest = this.authorSuggest.filter(x => x !== name);
        this.notice = `⭐ «${name.replace(/_/g, ' ')}» — в любимых авторах.`;
      } catch (e) { this.error = 'Не получилось добавить автора'; }
    },
    pickOption(o) { this.draft = String(o || ''); this.options = []; },
    setLen(id) { this.rpLen = id; saveRpLen(id); },
    rpShown(id) { return !this.rpHidden.includes(id); },
    editStateList(key) {
      const titles = { places: 'Карта сцены, по строке на место:', decisions: 'Журнал выборов, по строке на запись:', inv: 'Инвентарь, по строке на предмет (с количеством, например «монетки SP ×120»):', quests: 'Задания, по строке на задание:', stats: 'Характеристики, по строке (например «Элайна — здоровье: 8/10»):' };
      const cur = (this.rpState[key] || []).join('\n');
      const t = window.prompt(titles[key] || 'Список:', cur);
      if (t === null) return;
      this.rpState = { ...this.rpState, [key]: t.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30) };
      saveRpState(this.rpState);
    },
    showTimeline() {
      const list = this.rpState.decisions || [];
      window.alert(list.length ? 'Таймлайн выборов:\n' + list.map((x, i) => (i + 1) + '. ' + x).join('\n') : 'Пока нет записей в журнале.');
    },
    refreshStats() {
      return this.send('Обнови характеристики всех персонажей по текущей сцене: перечисли их в state.stats с именами, например «Элайна — здоровье: 8/10».', '', '↻ Характеристики', { talk: true });
    },
    sceneSummary() {
      return this.send('Сделай короткий итог сцены для новой сессии: кто где, что решено, что открыто, ключевые выборы пользователя (3-6 пунктов по одной строке).', '', '📋 Итог сцены', { talk: true });
    },
    closeBook() { this.bookOpen = false; },
    editWeather() { const t = window.prompt('Погода и сезон сейчас (например: дождь, поздняя осень, холодно):', loadWeather()); if (t === null) return; saveWeather(t.trim()); this.weatherDraft = t.trim(); },
    startCombat() { return this.send('Начинаем бой по раундам: определи инициативу всех участников (d20 + ловкость или навык), покажи порядок ходов, затем веди раунды — в каждом ходе один действие на участника, в конце раунда короткий итог и что изменилось.', '', '⚔ Бой по раундам', { talk: true }); },
    nextRound() { return this.send('Следующий раунд боя: проведи ходы по порядку инициативы, учти последствия прошлого раунда и заверши коротким итогом.', '', '⚔ Следующий раунд', { talk: true }); },
    rumor() { return this.send('Пусть в этом месте пользователь услышит слух. Реши сам, правдивый он или ложный, но не раскрывай это в тексте. Если слух важен, запиши его в state.quests как «Слух: …».', '', '👂 Слух', { talk: true }); },
    worldTick() { return this.send('Мир живёт сам: без участия персонажа сделай ход — новость, встреча или смену погоды — и коротко опиши. Если это важно, запиши в state.quests.'); },
    bookTabsShown() { return this.bookTabs.filter(t => t.id !== 'magic' || this.rpPrefs.magic); },
    editMagic(key) {
      const m = this.magic;
      if (key === 'skills') {
        const t = window.prompt('Активные скиллы, по строке на скилл:', m.skills.join('\n'));
        if (t === null) return;
        m.skills = t.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12).map(x => x.slice(0, 60));
      } else if (key === 'fear') {
        const t = window.prompt('Страх персонажа (коротко):', m.fear);
        if (t === null) return;
        m.fear = t.trim().slice(0, 200);
      } else {
        const t = window.prompt(key === 'charisma' ? 'Харизма от 1 до 10:' : 'Сила против торговца от 1 до 10 (5 — равный):', m[key]);
        if (t === null) return;
        const n = parseInt(t, 10);
        if (!Number.isFinite(n)) return;
        m[key] = Math.min(10, Math.max(1, n));
      }
      this.magic = { ...m };
      saveMagic(this.magic);
    },
    setBookTab(id) { this.bookTab = id; this.playPage(); },
    playPage() {
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const ctx = this._ac || (this._ac = new C());
        const len = Math.floor(ctx.sampleRate * 0.18);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * 0.25;
        const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
      } catch { /* sound is optional */ }
    },
    togglePin() { const id = this.bookTab; this.pinned = this.pinned.includes(id) ? this.pinned.filter(x => x !== id) : [...this.pinned, id]; savePinned(this.pinned); },
    editEquip(key, label) {
      const t = window.prompt(label + ' (что надето):', this.equip[key] || '');
      if (t === null) return;
      this.equip = { ...this.equip, [key]: t.trim().slice(0, 120) }; saveEquip(this.equip);
    },
    editBestiary() {
      const cur = this.bestiary.map(b => b.name + (b.note ? ': ' + b.note : '')).join('\n');
      const t = window.prompt('Монстры, по строке: «Имя: заметка»', cur);
      if (t === null) return;
      this.bestiary = t.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [n, ...r] = x.split(':'); return { name: n.trim().slice(0, 60), note: r.join(':').trim().slice(0, 200) }; });
      saveBestiary(this.bestiary);
    },
    editShop() {
      const cur = this.shop.map(g => g.name + ' — ' + g.price).join('\n');
      const t = window.prompt('Товары, по строке: «Название — цена»', cur);
      if (t === null) return;
      this.shop = t.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [n, ...r] = x.split('—'); return { name: n.trim().slice(0, 80), price: r.join('—').trim().slice(0, 40) || '?' }; });
      saveShop(this.shop);
    },
    buyItem(g) {
      if (!window.confirm(`Купить ${g.name} за ${g.price}?`)) return;
      this.bookOpen = false;
      return this.send(`Покупаю: ${g.name} за ${g.price}. Спиши цену и добавь предмет в инвентарь, если хватает денег.`, '', '🛒 ' + g.name, { talk: true });
    },
    useItem(i) {
      const it = (this.rpState.inv || [])[i]; if (!it) return;
      if (!window.confirm('Использовать: ' + it + '?')) return;
      this.bookOpen = false;
      return this.send(`Использую предмет: ${it}. Опиши, что это даёт, и убери предмет, если он расходуется.`, '', '🎒 ' + it, { talk: true });
    },
    dropItem(i) {
      if (!window.confirm('Выбросить этот предмет?')) return;
      this.rpState = { ...this.rpState, inv: (this.rpState.inv || []).filter((_, k) => k !== i) };
      saveRpState(this.rpState);
    },
    exportBook() {
      const r = this.rpState; const sec = (t, a) => (a && a.length ? `${t}:\n- ${a.join('\n- ')}\n\n` : '');
      const e = this.equip; const eq = EQUIP_SLOTS.filter(([k]) => e[k]).map(([k, l]) => `${l}: ${e[k]}`);
      const text = `КНИГА ПЕРСОНАЖА\n\n${sec('Инвентарь', r.inv)}${sec('Экипировка', eq)}${sec('Задания', r.quests)}${sec('Характеристики', r.stats)}${sec('Отношения', r.links)}${sec('Журнал выборов', r.decisions)}${sec('Карта', r.places)}${sec('Бестиарий', this.bestiary.map(b => b.name + (b.note ? ': ' + b.note : '')))}${sec('Магазин', this.shop.map(g => g.name + ' — ' + g.price))}${sec('Заметки', this.userNotes ? [this.userNotes] : [])}`;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'rp-book.txt'; a.click();
    },
    barSave() { saveBars(this.bars); },
    tasteSave() { saveTaste(this.taste); },
    tasteAdd() {
      if (this.taste.length >= 40) { this.notice = 'Максимум 40 записей'; return; }
      const t = window.prompt('Что нравится (коротко):', ''); if (!t || !t.trim()) return;
      this.taste = [...this.taste, t.trim().slice(0, 160)]; this.tasteSave();
    },
    tasteEdit(i) {
      const t = window.prompt('Исправьте запись:', this.taste[i]); if (t === null) return;
      this.taste = this.taste.map((x, k) => k === i ? (t.trim().slice(0, 160) || x) : x); this.tasteSave();
    },
    tasteDel(i) { if (!window.confirm('Удалить запись из списка?')) return; this.taste = this.taste.filter((_, k) => k !== i); this.tasteSave(); },
    barAdd() {
      if (this.bars.length >= 12) { this.notice = 'Максимум 12 ресурсов'; return; }
      const name = window.prompt('Название ресурса (например, «мана»):', ''); if (!name || !name.trim()) return;
      const max = parseInt(window.prompt('Максимум:', '100'), 10); if (!Number.isFinite(max) || max < 1) return;
      this.bars = [...this.bars, { name: name.trim().slice(0, 40), cur: Math.min(max, 1000000000), max: Math.min(1000000000, max) }];
      this.barSave();
    },
    barEdit(i) {
      const b = this.bars[i];
      const name = window.prompt('Название:', b.name); if (name === null) return;
      const max = parseInt(window.prompt('Максимум:', String(b.max)), 10); if (!Number.isFinite(max) || max < 1) return;
      this.bars = this.bars.map((x, k) => k === i ? { name: name.trim().slice(0, 40), max: Math.min(1000000000, max), cur: Math.min(x.cur, max) } : x);
      this.barSave();
    },
    barDel(i) { if (!window.confirm('Удалить ресурс?')) return; this.bars = this.bars.filter((_, k) => k !== i); this.barSave(); },
    barSpend(i) {
      const b = this.bars[i];
      const n = parseInt(window.prompt(`Сколько потратить из «${b.name}» (сейчас ${b.cur}):`, '0'), 10); if (!Number.isFinite(n) || n <= 0) return;
      if (n > b.cur) this.notice = `Не хватает «${b.name}»: ${b.cur} из ${n}`;
      this.bars = this.bars.map((x, k) => k === i ? { ...x, cur: Math.max(0, x.cur - n) } : x);
      this.barSave();
    },
    barRestore(i) {
      const b = this.bars[i];
      const n = parseInt(window.prompt(`Сколько восстановить «${b.name}» (сейчас ${b.cur} из ${b.max}):`, '0'), 10); if (!Number.isFinite(n) || n <= 0) return;
      this.bars = this.bars.map((x, k) => k === i ? { ...x, cur: Math.min(x.max, x.cur + n) } : x);
      this.barSave();
    },
    isNoCount(x) { return this.nocount.includes(itemBase(x).toLowerCase()); },
    toggleNoCount(x) { const b = itemBase(x).toLowerCase(); this.nocount = this.nocount.includes(b) ? this.nocount.filter(y => y !== b) : [...this.nocount, b]; saveNoCount(this.nocount); },
    upgBonus() { return this.upgrades.reduce((s, u) => s + u.level * u.bonus, 0); },
    upgCost(u) { return upgradeCost(u.base, u.level); },
    upgSave() { saveUpgrades(this.upgrades); },
    upgAdd() {
      if (this.upgrades.length >= 12) { this.notice = 'Максимум 12 улучшений'; return; }
      const name = window.prompt('Название улучшения (например, «Вес»):', ''); if (!name || !name.trim()) return;
      const bonus = parseInt(window.prompt('Сколько даёт +к вместимости за одну покупку:', '5'), 10); if (!Number.isFinite(bonus) || bonus < 0) return;
      const currency = window.prompt('Чем платим (название предмета, например «камушек»):', ''); if (!currency || !currency.trim()) return;
      const base = parseInt(window.prompt('Цена первой покупки (в этом предмете):', '5'), 10); if (!Number.isFinite(base) || base < 1) return;
      this.upgrades = [...this.upgrades, { name: name.trim().slice(0, 60), bonus: Math.min(1000, bonus), currency: currency.trim().slice(0, 60), base: Math.min(100000, base), level: 0 }];
      this.upgSave();
    },
    upgEdit(i) {
      const u = this.upgrades[i];
      const name = window.prompt('Название:', u.name); if (name === null) return;
      const bonus = parseInt(window.prompt('+ вместимость за покупку:', String(u.bonus)), 10); if (!Number.isFinite(bonus) || bonus < 0) return;
      const currency = window.prompt('Предмет-валюта:', u.currency); if (currency === null) return;
      const base = parseInt(window.prompt('Цена первой покупки:', String(u.base)), 10); if (!Number.isFinite(base) || base < 1) return;
      this.upgrades = this.upgrades.map((x, k) => k === i ? { ...x, name: name.trim().slice(0, 60), bonus: Math.min(1000, bonus), currency: currency.trim().slice(0, 60), base: Math.min(100000, base) } : x);
      this.upgSave();
    },
    upgDel(i) { if (!window.confirm('Удалить улучшение из таблицы? Уже купленный бонус пропадёт.')) return; this.upgrades = this.upgrades.filter((_, k) => k !== i); this.upgSave(); },
    upgBuy(i) {
      const u = this.upgrades[i];
      const cost = upgradeCost(u.base, u.level);
      const have = (this.rpState.inv || []).filter(x => itemBase(x).toLowerCase() === u.currency.toLowerCase()).reduce((s, x) => s + itemQty(x), 0);
      if (have < cost) { this.notice = `Не хватает: ${u.currency} ${have} из ${cost}`; return; }
      this.rpState = { ...this.rpState, inv: takeFromInv(this.rpState.inv || [], u.currency, cost) };
      saveRpState(this.rpState);
      this.upgrades = this.upgrades.map((x, k) => k === i ? { ...x, level: x.level + 1 } : x);
      this.upgSave();
      this.notice = `Куплено: ${u.name}, вместимость +${u.bonus}`;
    },
    invCount() { return (this.rpState.inv || []).filter(x => !this.isNoCount(x)).reduce((sum, x) => sum + itemQty(x), 0); },
    wallet() { return (this.rpState.inv || []).filter(x => /\bSP\b/i.test(x)); },
    editCap() { const t = window.prompt('Вместимость рюкзака (сколько слотов):', String(this.invCap)); const n = parseInt(t, 10); if (!n || n < 1) return; this.invCap = Math.min(1000, n); try { localStorage.setItem('booru-ai-rp-invcap', String(this.invCap)); } catch { /* ignore */ } },
    saveUserNotes() { try { localStorage.setItem('booru-ai-rp-usernotes', this.userNotes); } catch { /* ignore */ } },
    switchActor() {
      const name = (this.actorDraft || '').trim().slice(0, 40);
      if (!name) return;
      this.rpState = { ...this.rpState, actor: name };
      saveRpState(this.rpState);
      this.actorDraft = '';
      return this.send(`Переключаемся: теперь действует ${name}. Опиши её ход и что с ней происходит дальше, а не действия других персонажей.`, '', `🔀 ${name}`);
    },
    toggleRpGroup(id) { this.rpHidden = this.rpHidden.includes(id) ? this.rpHidden.filter(x => x !== id) : [...this.rpHidden, id]; saveRpHidden(this.rpHidden); },
    toggleRpPanel() { this.rpPanelOpen = !this.rpPanelOpen; try { localStorage.setItem(profileKey('booru-ai-rp-panel'), this.rpPanelOpen ? '1' : '0'); } catch { /* ignore */ } },
    retryFailed() { const t = this.failedText; this.failedText = ''; if (this.messages.length && this.messages[this.messages.length - 1].role === 'user') this.messages.pop(); this.send(t); },
    idleTick() {
      const p = this.rpPrefs;
      if (!this.ui.rpOnly || !p.idleMin || this.busy || this.chronBusy || !this.messages.length) return;
      if (this.messages[this.messages.length - 1].role !== 'assistant') return;
      if (Date.now() - this.lastUserAt < p.idleMin * 60000) return;
      this.send('(Тишина: пользователь молчит. Продолжи сцену сам: персонаж делает или говорит что-то.)');
    },
    async cardCheckTick() {
      const p = this.rpPrefs;
      if (!this.ui.rpOnly || !p.checkEveryH || !this.cfg.key) return;
      const now = Date.now();
      if (now - cardCheckAt() < p.checkEveryH * 3600000) return;
      const card = this.ui.card || {};
      const text = ['name', 'look', 'character', 'speech', 'callMe', 'limits'].map(k => card[k]).filter(Boolean).join('\n');
      const lastA = [...this.messages].reverse().find(m => m.role === 'assistant' && !m.check && !m.compare);
      if (!text || !lastA) return;
      setCardCheckAt(now);
      const res = await checkReply(this.cfg, ['Карточка персонажа:\n' + text], lastA.text);
      this.messages.push({ role: 'assistant', text: res.ok ? '🗂 Проверка карточки: ' + res.text : '🗂 Проверка карточки не удалась: ' + res.error, check: true });
      saveChat(this.messages);
    },
    async updateDict() {
      if (this.dictBusy || this.busy) return;
      this.dictBusy = true; this.error = '';
      try {
        const hist = this.messages.slice(-40).map(m => ({ role: m.role, content: m.text }));
        const t = String(await callAi(this.cfg, DICT_SYSTEM, [...hist, { role: 'user', content: 'Составь словарь.' }], '', 500) || '').trim();
        if (!t) throw new Error('ИИ ответил пустым текстом.');
        saveDict(t);
        this.messages.push({ role: 'assistant', text: '📚 Словарь обновлён:\n' + t, check: true }); saveChat(this.messages);
      } catch (e) { this.error = 'Словарь: ' + (e && e.message ? e.message : 'ошибка'); }
      this.dictBusy = false;
    },
    game(kind) { this.send(GAME_PROMPTS[kind]); },
    goLocation(l) { this.send('Переход в локацию: ' + l + '. Опиши место и что в нём происходит.'); },
    async writeChapter(kind = 'chapter') {
      if (this.chronBusy || this.busy || !this.messages.length) return;
      this.chronBusy = true; this.error = '';
      try {
        const hist = this.messages.slice(-12).map(m => ({ role: m.role, content: m.text }));
        const sys = (kind === 'diary' ? DIARY_SYSTEM : CHRONICLE_SYSTEM) + (loadScene() ? '\n\nКонспект сцены:\n' + loadScene() : '');
        const text = String(await callAi(this.cfg, sys, [...hist, { role: 'user', content: 'Напиши главу летописи по этой сцене.' }], '', 700) || '').trim();
        if (!text) throw new Error('ИИ ответил пустым текстом.');
        addChapter(text, kind); this.chronicle = loadChronicle(); this.chronOpen = true;
      } catch (e) { this.error = 'Не получилось написать главу: ' + (e && e.message ? e.message : 'ошибка'); }
      this.chronBusy = false;
    },
    react(r) { this.send('(' + r + ')'); },
    tone(t) { this.send('Сделай сцену ' + t + '. Опиши, как это меняет обстановку.'); },
    stuck() { this.send('Я в тупике: предложи 3 варианта, что можно сделать дальше.'); },
    hook() { const g = this.rpPrefs.genre; this.send('Предложи 3 сюжетных крючка' + (g ? ' в жанре: ' + g : '') + '.'); },
    addSound(s) { this.draft = (this.draft ? this.draft + ' ' : '') + s; },
    async turningPoint() {
      await this.writeChapter('chapter');
      const last = this.chronicle[this.chronicle.length - 1];
      if (last && !last.star) toggleStar(last.id);
      this.chronicle = loadChronicle();
    },
    starChapter(c) { toggleStar(c.id); this.chronicle = loadChronicle(); },
    recap() { this.send('Коротко перескажи, что произошло до этого момента, в 3–4 предложениях, от лица рассказчика.'); },
    dropChapter(c) { if (!window.confirm('Удалить главу?')) return; removeChapter(c.id); this.chronicle = loadChronicle(); },
    likeMsg(i) {
      const m = this.messages[i];
      if (!m) return;
      const why = window.prompt('Почему понравилось? (можно оставить пустым)', '');
      if (why === null) return;
      addLike(m.text, why.trim());
      this.notice = 'Запомнил: буду писать разнообразнее в этом духе';
    },
    async checkMsg(i) {
      const m = this.messages[i];
      if (!m || m.checking) return;
      this.messages[i] = { ...m, checking: true };
      const res = await checkReply(this.cfg, loadRules(), m.text);
      const idx = this.messages.indexOf(m);
      const cur = this.messages[idx] || m;
      this.messages.splice(idx >= 0 ? idx : i, 1, { ...cur, checking: false });
      this.messages.splice((idx >= 0 ? idx : i) + 1, 0, { role: 'assistant', text: res.ok ? '🔍 Проверка: ' + res.text : '🔍 Проверка не удалась: ' + res.error, check: true });
      saveChat(this.messages);
    },
    async compareLast() {
      const u = [...this.messages].reverse().find(x => x.role === 'user');
      if (!u || this.busy) return;
      if (!this.cfg.backup || !this.cfg.backup.key) { this.error = 'Для сравнения добавьте запасной ИИ в ⚙️.'; return; }
      this.busy = true;
      try {
        const { a, b } = await compareAnswers(this.cfg, this.cfg.backup, this.messages.slice(-8));
        this.messages.push({ role: 'assistant', text: '🅰 Основной ИИ:\n' + a, compare: true }, { role: 'assistant', text: '🅱 Запасной ИИ:\n' + b, compare: true });
        saveChat(this.messages);
      } finally { this.busy = false; }
    },
    timeTap(c) { this.send(timeMessage(c.text)); },
    seeArt() { this.send('Опиши, что видит персонаж на этом арте, и продолжи сцену от его лица.', '', '', { forceImage: true }); },
    dismissNote() { this.rpNote = ''; saveRpNote(''); },
    savePoint() {
      const snap = { label: this.messages.length + ' сообщ.', messages: this.messages.slice(-80).map(m => ({ role: m.role, text: m.text, art: m.art, media: m.media, options: m.options })), scene: loadScene(), rel: this.rel, state: this.rpState };
      this.savePoints = [...loadSavePoints()]; addSavePoint(snap); this.savePoints = loadSavePoints();
    },
    restorePoint(p) {
      this.messages = p.messages.map(m => ({ ...m })); this.asks = []; this.pending = []; this.options = [];
      saveChat(this.messages); saveScene(p.scene || ''); this.rel = p.rel; saveRel(p.rel);
      this.rpState = p.state || { status: '', inv: [] }; saveRpState(this.rpState);
    },
    dropPoint(p) { removeSavePoint(p.id); this.savePoints = loadSavePoints(); },
    rollDice() { this.send(rollD20().text); },
    sceneTap(c) { this.send(sceneMessage(c.text)); },
    startScenario(s) { this.wipeChat(); saveScene(s.prompt); this.scenOpen = false; this.send(`Начинаем сценарий «${s.title}».`); },
    removeScenario(s) { deleteScenario(s.id); this.scenList = allScenarios(); },
    showScene() { return this.send('Покажи картинкой текущий момент сцены: выбери подходящий арт по тегам.', '', '🖼 Показать сцену', { talk: true }); },
    sceneTimeline() { return this.send('Коротко перечисли основные события сцены по порядку (3-6 пунктов, по одной строке).', '', '📜 Что было', { talk: true }); },
    anotherVariant() { return this.send('Ответь иначе: другим вариантом того же момента, с другой реакцией персонажа.', '', '🔁 Другой вариант', { talk: true }); },
    continueByArt() { this.send('Продолжи сцену, используя этот арт как иллюстрацию к происходящему: что на нём, как это вписывается в историю.', '', '🎬 Продолжить по арту', { forceImage: true }); },
    suggestTags() { this.send('Посмотри на арт и предложи до 10 английских booru-тегов, которых не хватает в его списке тегов. Верни их в поле "addTags", а в "say" напиши одну короткую фразу.', '', '🏷 Предложи недостающие теги', { forceImage: true, talk: true }); },
    saveSuggestedTags() {
      const picked = this.tagSuggest.filter(x => x.on).map(x => x.tag);
      if (picked.length && this.post) { const old = getPostNote(this.post); setPostNote(this.post, `${old ? old + '\n' : ''}ИИ-теги: ${picked.join(' ')}`); this.notice = 'Сохранено в заметку к арту.'; }
      this.tagSuggest = [];
    },
    toggleTalk(e) { this.talk = e.target.checked; try { localStorage.setItem('booru-ai-talk', this.talk ? 'on' : 'off'); } catch { /* ignore */ } },
    async attachPhoto(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || this.busy) return;
      try {
        const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
        const k = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', 0.85);
        await this.send(this.draft.trim() || 'Посмотри на это фото.', data, '', { photo: true, thumb: data });
      } catch { this.error = 'Не удалось прочитать фото.'; }
    },
    toggleChatMenu() { this.chatMenu = !this.chatMenu; this.archived = loadArchive(); },
    // Keep the current chat in the saved list and start an empty one
    archiveNow() { saveAndStartNew(); this.reloadChat(); },
    openChat(id) { if (openArchived(id)) this.reloadChat(); },
    reloadChat() { this.messages = loadChat(); this.asks = []; this.pending = []; this.options = []; this.chatMenu = false; this.archived = loadArchive(); },
    wipeChat() { this.messages = []; this.asks = []; this.pending = []; clearChat(); },
    openFull(thumb) {
      this.activeTag = null;
      const p = this.post;
      const src = p && mediaKind(p) === 'image' ? (p.sample_url || p.large_file_url || p.file_url) : '';
      this.fullArt = src || thumb;
    },
    async locateTags() {
      const p = this.post; if (!p || this.busy) return;
      this.locateErr = ''; this.boxes = [];
      const tags = [p.tag_string_artist, p.tag_string_character, p.tag_string_copyright, p.tag_string_general].join(' ').split(/\s+/).filter(Boolean).slice(0, 15);
      if (!tags.length) { this.locateErr = 'У арта нет тегов'; return; }
      this.busy = true;
      try {
        const img = await this.loadPostImage();
        const prompt = `Для каждого тега укажи, где он находится на картинке. Теги: ${tags.join(', ')}. Ответь ТОЛЬКО JSON вида {"items":[{"tag":"тег","x":0,"y":0,"w":10,"h":10}]} где x,y,w,h — проценты (0-100) от размера картинки. Пропусти теги, которые не видно на картинке.`;
        const raw = await askAi(this.cfg, [{ role: 'user', text: prompt }], p, img, { forceImage: true, talk: true });
        const m = /\{[\s\S]*\}/.exec(String(raw || ''));
        const items = m ? (JSON.parse(m[0]).items || []) : [];
        const clamp = v => Math.max(0, Math.min(100, Number(v) || 0));
        this.boxes = items.filter(b => b && b.tag && Number(b.w) > 0 && Number(b.h) > 0).map(b => ({ tag: String(b.tag).replace(/_/g, ' '), x: clamp(b.x), y: clamp(b.y), w: clamp(b.w), h: clamp(b.h) }));
        if (!this.boxes.length) this.locateErr = 'Не удалось найти теги на картинке';
      } catch (e) {
        this.locateErr = 'Не вышло определить места тегов: ' + (e && e.message ? e.message : 'ошибка');
      } finally { this.busy = false; }
    },
    async describeArt() {
      const p = this.post;
      const r = await this.send('Опиши простыми словами, что происходит на этом арте и какое от него настроение.', '', '👁 Что на арте?', { forceImage: true });
      if (p) {
        const { isFavTag, isFavArtist, refreshFavMarks } = await import('../services/favMarks.js');
        await refreshFavMarks(true);
        const groups = [['Автор', p.tag_string_artist, t => isFavArtist(t)], ['Персонаж', p.tag_string_character, isFavTag], ['Франшиза', p.tag_string_copyright, isFavTag], ['Теги', p.tag_string_general, isFavTag]];
        const lines = groups.map(([name, str, has]) => {
          const list = String(str || '').split(/\s+/).filter(Boolean);
          if (!list.length) return '';
          return `${name}: ` + list.map(t => `${has(t) ? '✓' : '✗'} ${t.replace(/_/g, ' ')}`).join(', ');
        }).filter(Boolean);
        if (lines.length) this.messages.push({ role: 'assistant', text: `🏷 Теги арта (✓ — в ваших любимых, ✗ — нет):\n${lines.join('\n')}`, via: '' });
      }
      return r;
    },
    pt(e) {
      const r = e.currentTarget.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
    },
    penDown(e) {
      if (this.tool !== 'pen') return;
      e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
      this.drawing = { v: this.markVal, pts: [this.pt(e)] };
      this.marks.push(this.drawing);
    },
    penMove(e) {
      if (!this.drawing) return;
      const p = this.pt(e);
      const last = this.drawing.pts[this.drawing.pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 0.004) this.drawing.pts.push(p);
    },
    penUp() {
      // A touch without movement still leaves a dot
      if (this.drawing && this.drawing.pts.length === 1) this.drawing.pts.push([this.drawing.pts[0][0] + 0.002, this.drawing.pts[0][1]]);
      this.drawing = null;
    },
    addMark(e) {
      // dots are gone: only the pencil marks the art
      // eslint-disable-next-line no-constant-condition
      if (true) return;
      const r = e.currentTarget.getBoundingClientRect();
      this.marks.push({ x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), v: this.markVal });
    },
    async sendMarks() {
      // Burn the circles into the picture so the model sees them
      const img = new Image();
      await new Promise(res => { img.onload = res; img.src = this.imgData; });
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const rad = Math.max(14, c.width * 0.035);
      g.lineWidth = Math.max(3, rad / 4); g.font = `bold ${Math.round(rad * 1.4)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const m of this.marks.filter(x => x.pts)) {
        g.strokeStyle = m.v > 0 ? '#22c55e' : '#ef4444';
        g.lineWidth = Math.max(4, c.width * 0.012); g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        m.pts.forEach((p, i) => (i ? g.lineTo(p[0] * c.width, p[1] * c.height) : g.moveTo(p[0] * c.width, p[1] * c.height)));
        g.stroke();
      }
      g.lineWidth = Math.max(3, rad / 4);
      for (const m of this.marks.filter(x => !x.pts)) {
        g.strokeStyle = m.v > 0 ? '#22c55e' : '#ef4444'; g.fillStyle = g.strokeStyle;
        g.beginPath(); g.arc(m.x * c.width, m.y * c.height, rad, 0, Math.PI * 2); g.stroke();
        g.fillText(m.v > 0 ? '+' : '−', m.x * c.width, m.y * c.height + 1);
      }
      const text = `${describeMarks(this.marks)}${this.markNote ? `\nКомментарий: ${this.markNote}` : ''}`;
      const marks = this.marks.length;
      if (this.mode === 'strike') { this.$emit('close'); strikeInBackground(text, c.toDataURL('image/jpeg', 0.85)); return; }
      this.marking = false; this.marks = []; this.markNote = '';
      await this.send(text, c.toDataURL('image/jpeg', 0.85), `🖍️ Отметок: ${marks}${text.includes('Комментарий') ? ' + комментарий' : ''}`);
    },
    askAboutTags() {
      const known = [...(this.notes || []).map(n => String(n)).join(' ').split(/\s+/)];
      const tags = pickTagsToAsk(this.post, { known });
      if (!tags.length) { this.notice = 'Про все теги этого арта я уже спрашивал. Откройте другой арт или напишите мне сами.'; return; }
      markAsked(tags);
      this.send(`Спроси меня, нравятся ли мне именно эти теги этого арта: ${tags.join(', ')}. Коротко объясни, что каждый значит, и задай по одному вопросу. Про другие теги пока не спрашивай.`);
    },
    async send(text, image = '', shown = '', opts = {}) {
      const t = String(text || '').trim();
      if (!t || this.busy) return;
      this.draft = ''; this.error = ''; this.notice = '';
      {
        // Short commands that act on the memory directly, without a model call
        if (/^сбрось\s+вкус\b/i.test(t)) {
          if (window.confirm('Сбросить вывод о вкусе по лайкам и избранному? Пожелания и списки не меняются.')) { clearLikedTaste(); this.notice = 'Вывод о вкусе сброшен'; }
          return;
        }
        const forget = t.match(/^забудь\s+(?:про\s+)?(.+)$/i);
        if (forget) {
          const what = forget[1].trim().slice(0, 80);
          const wishesBefore = loadWishes().length;
          removeWish(what);
          const notes = loadNotes();
          const kept = notes.filter(n => !String(n).toLowerCase().includes(what.toLowerCase()));
          if (kept.length !== notes.length) saveNotes(kept);
          this.notice = loadWishes().length !== wishesBefore || kept.length !== notes.length ? `Забыл: ${what}` : `Не нашёл «${what}» в пожеланиях и заметках`;
          return;
        }
        if (/^(покажи|что)\s+(ты\s+)?(знаешь|помнишь)/i.test(t)) {
          const wishes = loadWishes().map(w => w.text).join(', ') || 'нет';
          this.notice = `Пожелания: ${wishes}. Вкус по лайкам: ${likedTasteText() || 'нет'}. Заметок: ${loadNotes().length}.`;
          return;
        }
      }
      {
        const m = t.match(/^(?:добавь|добавить|внеси|внести)\s+(?:в\s+(?:состав|сцену)\s+)?(?:персонажа\s+|персонажей\s+)?(.+)$/i);
        if (m) {
          const rest = m[1].trim();
          const name = rest.split(/[,:—–-]|\s+с\s|\s+как\s/)[0].trim().slice(0, 40);
          const desc = rest.slice(rest.indexOf(name) + name.length).replace(/^[\s,:—–-]+/, '').trim().slice(0, 1000);
          if (name) {
            const have = (this.rpPrefs.cast || []).map(x => x.split(':')[0].trim().toLowerCase());
            if (have.includes(name.toLowerCase())) { this.notice = `${name} уже в составе сцены`; }
            else if ((this.rpPrefs.cast || []).length >= 20) { this.notice = 'Состав сцены заполнен (20)'; }
            else {
              this.rpPrefs = { ...this.rpPrefs, cast: [...(this.rpPrefs.cast || []), `${name}: ${desc || 'характер не задан'}`] };
              saveRpPrefs(this.rpPrefs);
              this.notice = `Добавлено в состав сцены: ${name}`;
            }
          }
        }
      }
      { const la = this.messages[this.lastAssistant]; if (this.ui.rpOnly && la && Array.isArray(la.options) && la.options.includes(t)) addChoice(t); }
      this.lastUserAt = Date.now();
      const msg = { role: 'user', text: t, shown };
      if (opts.thumb) msg.art = opts.thumb;
      else if (this.cfg.vision && this.post && !image) msg.art = this.thumb(this.post);
      this.messages.push(msg);
      this.options = []; this.hints = []; this.searchQ = ''; this.authorSuggest = [];
      if (this.talk || this.ui.rpOnly) opts = { ...opts, talk: true };
      this.busy = true;
      try {
        let img = image;
        if (!img && (opts.forceImage || (this.cfg.vision && !this.eco)) && this.post) {
          try { img = mediaKind(this.post) === 'image' ? await this.loadPostImage() : await loadPostFrames(this.post); } catch { if (opts.forceImage) throw new Error('Не удалось загрузить картинку арта (файл не скачался или слишком большой).'); }
        }
        const prefsNow = (await StorageService.getPreferences()) || {};
        const raw = await askAi(this.cfg, this.messages, this.post, img, { ...opts, registry: (opts.talk || !NEEDS_APP.test(t)) ? '' : describeRegistry(useSettingsStore(), prefsNow) });
        const r = parseAiReply(raw);
        const ex = this.ui.rpOnly ? parseRpExtras(raw) : { rel: 0, scenario: null, dict: [] };
        if (ex.state && ex.state.bars && ex.state.bars.length) { const br = applyBarOps(ex.state.bars); this.bars = loadBars(); if (br.failed.length) this.notice = 'Не хватает ресурса: ' + br.failed.join('; '); }
        if (ex.dict && ex.dict.length) addDictLines(ex.dict);
        if (ex.state) {
          const old = this.rpState;
          if (ex.state.newCast && ex.state.newCast.length) {
            const have = (this.rpPrefs.cast || []).map(x => x.split(':')[0].trim().toLowerCase());
            const fresh = ex.state.newCast.filter(x => { const n = x.split(':')[0].trim().toLowerCase(); return n && !have.includes(n); });
            if (fresh.length) { this.rpPrefs = { ...this.rpPrefs, cast: [...(this.rpPrefs.cast || []), ...fresh].slice(0, 20) }; saveRpPrefs(this.rpPrefs); }
          }
          this.rpState = { actor: old.actor || '', links: ex.state.links.length ? ex.state.links : (old.links || []), moods: ex.state.moods.length ? ex.state.moods : (old.moods || []), memories: [...(old.memories || []), ...ex.state.memories].slice(-30), quests: ex.state.quests.length ? ex.state.quests : (old.quests || []), places: ex.state.places.length ? ex.state.places : (old.places || []), decisions: [...(old.decisions || []), ...ex.state.decisions].slice(-30), status: ex.state.status || old.status, inv: ex.state.inv.length ? ex.state.inv : old.inv, present: ex.state.present.length ? ex.state.present : old.present, clock: ex.state.clock || old.clock, goals: ex.state.goals || old.goals, stats: ex.state.stats && ex.state.stats.length ? ex.state.stats : (old.stats || []) };
          saveRpState(this.rpState);
        }
        if (ex.note) { this.rpNote = ex.note; saveRpNote(ex.note); }
        if (ex.rel) { this.rel = Math.min(100, Math.max(0, this.rel + ex.rel)); saveRel(this.rel); }
        const savedScen = ex.scenario ? saveScenario(ex.scenario) : null;
        if (savedScen) this.scenList = allScenarios();
        const prevScene = loadScene();
        this.hints = r.next || []; this.searchQ = r.search || ''; this.authorSuggest = (r.authors || []).filter(a => !(this.post && String(this.post.tag_string_artist || '').split(/\s+/).includes(a)));
        // Never show raw JSON to the user: if the reply came back broken, say so instead
        if (r.say && /"(options|show|state|search|rel)"\s*:/.test(r.say)) r.say = '';
        let text2 = r.say || (r.actions.length ? 'Готово.' : 'ИИ вернул пустой ответ. Попробуйте ещё раз или добавьте запасной ИИ в ⚙️.');
        if (this.ui.rpOnly && r.say) { const prevA = this.messages[this.lastAssistant]; if (prevA && similar(prevA.text, r.say)) text2 = '⚠ Похоже на предыдущий ответ.\n\n' + text2; }
        if (savedScen) text2 += `\n\nСценарий «${savedScen.title}» добавлен в список.`;
        if (r.me && r.me.length) addLearnedMe(r.me);
        if (r.meOpinion) saveOpinion(r.meOpinion);
        if (r.taste && r.taste.length) { const fresh = r.taste.filter(x => !this.taste.includes(x)); if (fresh.length) { this.taste = [...this.taste, ...fresh].slice(0, 40); saveTaste(this.taste); } }
        if (r.newCast && r.newCast.length) {
          const have = (this.rpPrefs.cast || []).map(x => x.split(':')[0].trim().toLowerCase());
          const fresh = r.newCast.filter(x => { const n = x.split(':')[0].trim().toLowerCase(); return n && !have.includes(n); });
          if (fresh.length) { this.rpPrefs = { ...this.rpPrefs, cast: [...(this.rpPrefs.cast || []), ...fresh].slice(0, 20) }; saveRpPrefs(this.rpPrefs); }
        }
        if (buildRole(this.ui) && r.scene) saveScene(r.scene);
        // Answer choices are for roleplay only: outside RP no options are shown
        if (buildRole(this.ui)) {
          const core = ['Продолжить', 'Спросить, что делать', 'Промолчать'];
          this.options = (r.options || []).map(String).filter(o => o && !core.some(c => c.toLowerCase() === o.trim().toLowerCase())).slice(0, 4);
        } else {
          this.options = [];
        }
        if (opts.talk) r.actions = [];
        if (opts.diary && r.say) addDiary(r.say);
        { const have = new Set(String((this.post && (this.post.tag_string || this.post.tag_string_general)) || '').split(/\s+/)); this.tagSuggest = (r.addTags || []).filter(x => !have.has(x)).map(tag => ({ tag, on: true })); }
        let media = [];
        // Asked for a remembered art: only the loved list counts, the model's guessed tags are ignored
        const askRemembered = /(запомн|любим|из тех|которые ты)/i.test(t) && /(арт|картин|изображ|фото|пикч|пример)/i.test(t) && /(отправ|покаж|пришл|скин|дай|держи|пример)/i.test(t);
        if (askRemembered) r.show = [];
        if (askRemembered || (!(r.show && r.show.length) && /(арт|картин|изображ|фото|пикч)/i.test(t) && /(отправ|покаж|пришл|скин|дай|держи)/i.test(t))) {
          const loved = loadLoved().filter(l => l.thumb);
          if (loved.length) { const pick = loved[Math.floor(Math.random() * loved.length)]; media = [{ file_url: pick.full || pick.thumb, fallback_url: pick.thumb, tag_string: pick.tags || '' }]; }
          else if (askRemembered) text2 += '\n\nВ памяти пока нет любимых артов. Скажите «этот арт мне очень нравится» на арте, и я его запомню.';
        }
        // Roleplay: when the scene moved on and no art was picked, the AI's own search tags find one
        // How often the scene picks art on its own (setting «Подбор арта по сцене»)
        const explicitArt = /(арт|картин|изображ|фото|пикч|покаж)/i.test(t) && /(отправ|покаж|пришл|скин|дай|держи)/i.test(t);
        if (buildRole(this.ui)) {
          this.artTurns = (this.artTurns || 0) + 1;
          const every = this.rpPrefs.artEvery;
          const autoOk = every > 0 && this.artTurns % every === 0;
          if (!explicitArt && !askRemembered && !autoOk) r.show = [];
        }
        // Outside RP an art is sent back only when the user asked for one (a remark about an art's style is not a request)
        if (!buildRole(this.ui) && !explicitArt && !askRemembered) r.show = [];
        if (buildRole(this.ui) && !askRemembered && !explicitArt && this.rpPrefs.artEvery > 0 && this.artTurns % this.rpPrefs.artEvery === 0 && !(r.show && r.show.length) && r.search && r.scene && r.scene !== prevScene) {
          r.show = [{ tags: r.search, n: 1 }];
        }
        if (r.show && r.show.length && !askRemembered) {
          try { const st = useSettingsStore(); const allowBlocked = (() => { try { return localStorage.getItem(profileKey('booru-ai-show-blocked')) === '1'; } catch { return false; } })();
          media = await fetchShowArts(r.show, { ratings: st.ratings, blacklist: allowBlocked ? [] : st.activeBlacklist }); } catch { media = []; }
        }
        if (r.actions.length && opts.suggestOnly) {
          this.pending = r.actions.filter(a => a.type !== 'ratePost' && a.type !== 'lovePost').map(a => ({ ...a, on: true }));
        } else if (r.actions.length) {
          // Changes to settings and rules always wait for the user's tick
          const cfgNow = r.actions.filter(a => CONFIG_TYPES.includes(a.type));
          const tagNow = r.actions.filter(a => !CONFIG_TYPES.includes(a.type));
          if (tagNow.length) {
            const done = await this.commit(tagNow);
            text2 += `\n\n✅ ${done.join('; ')}`;
          }
          if (cfgNow.length) this.pending = cfgNow.map(a => ({ ...a, on: true }));
        }
        if (r.show && r.show.length && !media.length) text2 += `\n\n🖼 Не нашёл арт по тегам: ${r.show.map(x => x.tags).join(' | ')}. Попробуйте другие слова или 🖼 «Показать сцену».`;
        const savedRules = addRules(r.rules);
        if (savedRules.length) text2 += `\n\n📌 Правило запомнил навсегда: ${savedRules.join('; ')}`;
        const saved = addNotes(r.remember);
        if (saved.length) { this.notes = loadNotes(); text2 += `\n\n🧠 Запомнил: ${saved.join('; ')}`; }
        this.messages.push({ role: 'assistant', text: text2, media, via: getVia(), options: this.options });
        this.typeLast();
        this.asks = r.ask;
        this.refreshUsage();
      } catch (e) {
        // Keep the user's message on screen so the failure is visible next to it; retry resends it
        console.error('AI send failed', e);
        this.error = (e && e.message) || (e && e.name ? e.name : 'Не удалось связаться с ИИ');
        this.failedText = t;
      } finally {
        this.busy = false;
        saveChat(this.messages);
        this.$nextTick(() => { const el = this.$refs.log; if (el) el.scrollTop = el.scrollHeight; });
      }
    },
    async answer(q, id) {
      this.asks = this.asks.filter(x => x.tag !== q.tag);
      if (id === 'sometimes') { this.notice = `«${q.tag}» — иногда: без изменений.`; return; }
      await this.commit([{ type: id, tag: q.tag }]);
      this.notice = `Готово: «${q.tag}».`;
    },
  },
};
</script>
