// Roleplay extras: relationship level, reply length, d20 rolls, scene changes and start scenarios.
import { profileKey } from './profileKey.js';

const REL_KEY = () => profileKey('booru-ai-rel');
const LEN_KEY = () => profileKey('booru-ai-rp-len');
const SCEN_KEY = () => profileKey('booru-ai-scenarios');
const MAX_SCEN = 30;

export const RP_LENGTHS = [
  { id: 'short', label: 'коротко', line: 'Длина ответа: коротко, 1-2 предложения.' },
  { id: 'mid', label: 'средне', line: 'Длина ответа: средне, 3-5 предложений.' },
  { id: 'long', label: 'подробно', line: 'Длина ответа: подробно, 6-10 предложений с описанием обстановки и чувств.' },
];

// Relationship level 0-100 between the character and the user
export function loadRel() {
  try {
    const raw = localStorage.getItem(REL_KEY());
    if (raw === null) return 50;
    return Math.min(100, Math.max(0, Number(raw) || 0));
  } catch { return 50; }
}
export function saveRel(n) { try { localStorage.setItem(REL_KEY(), String(Math.min(100, Math.max(0, Math.round(n))))); } catch { /* ignore */ } }
export function relLine(n) {
  const tone = n < 25 ? 'холодный, настороженный' : n < 50 ? 'сдержанный, вежливый' : n < 75 ? 'тёплый, доверительный' : 'очень близкий, открытый';
  return `Привязанность персонажа к пользователю: ${n}/100 (${tone}). Тон ответа должен соответствовать этому уровню. В JSON добавь поле "rel": целое число от -10 до 10 — на сколько изменилась привязанность после этой реплики (0, если не изменилась).`;
}

export function loadRpLen() {
  try { const v = localStorage.getItem(LEN_KEY()); return RP_LENGTHS.some(l => l.id === v) ? v : 'mid'; } catch { return 'mid'; }
}
export function saveRpLen(id) { try { localStorage.setItem(LEN_KEY(), id); } catch { /* ignore */ } }
export function rpLenLine(id) { return (RP_LENGTHS.find(l => l.id === id) || RP_LENGTHS[1]).line; }

/** Random d20 roll, returned as the text the user sends. */
export function rollD20() {
  const n = 1 + Math.floor(Math.random() * 20);
  return { n, text: `🎲 Бросок d20: ${n}` };
}
export const D20_LINE = 'Если пользователь пишет «Бросок d20: N», это его проверка. Сам реши, что она проверяет (бой, скрытность, переговоры, поиск и т.д.) по происходящему в сцене, и учти характер, навыки и инвентарь персонажа из состояния: опытный боец на том же броске выигрывает там, где новичок проваливается. Итог честно: 1-5 — провал с последствием, 6-10 — частичный успех с осложнением, 11-15 — успех, 16-19 — хороший успех, 20 — отличный успех с бонусом. Опиши исход в сцене. Ты сам решаешь, есть ли в этой ситуации бафф или дебафф: если да, назначь модификатор от -5 до +5 (например, зелье силы +2, ранение -3, темнота -2, вдохновляющая речь +1) и напиши, откуда он и на сколько — в тексте сцены и в строке «Итог: N ± модификатор = X». Модификатор — только когда он оправдан ситуацией, без него обходись.';
// Every choice changes the story: the options are real branches, not decoration
export const CONSEQUENCE_LINE = 'Каждый вариант в options — настоящая развилка: за ним стоит своё последствие. Если важная опасность рядом (например, монстры почти победили героя и он прячется), предложи варианты вида «спрятаться дальше» / «выйти и отвлечь» и покажи, что будет дальше при каждом выборе — но не раскрывай исход заранее, пусть он вытекает из следующей сцены. Помни выборы и последствия в сюжете и состоянии.';
export const GUILD_LINE = 'Режим «Гильдия приключений»: персонаж состоит в гильдии, берёт задания (квесты) с наградами и опасностями, ходит в подземелья и встречает монстров, торгует, находит и тратит предметы. Веди квесты, награды и инвентарь в поле state (inv), состояние здоровья и опасности — в status.';

// Inventory and character state (kept per chat, updated by the AI)
const STATE_KEY = () => profileKey('booru-ai-rp-state');
export function loadRpState() {
  try { const o = JSON.parse(localStorage.getItem(STATE_KEY()) || 'null'); return o && typeof o === 'object' ? { status: String(o.status || ''), inv: Array.isArray(o.inv) ? o.inv.map(String) : [], present: Array.isArray(o.present) ? o.present.map(String) : [], clock: String(o.clock || ''), goals: String(o.goals || ''), stats: Array.isArray(o.stats) ? o.stats.map(String) : [], actor: String(o.actor || ''), links: Array.isArray(o.links) ? o.links.map(String) : [], moods: Array.isArray(o.moods) ? o.moods.map(String) : [], memories: Array.isArray(o.memories) ? o.memories.map(String) : [], places: Array.isArray(o.places) ? o.places.map(String) : [], decisions: Array.isArray(o.decisions) ? o.decisions.map(String) : [], warn: Array.isArray(o.warn) ? o.warn.map(String) : [], quests: Array.isArray(o.quests) ? o.quests.map(String) : [] } : { status: '', inv: [], present: [], clock: '', goals: '', stats: [], actor: '', links: [], moods: [], memories: [], places: [], decisions: [], warn: [], quests: [] }; } catch { return { status: '', inv: [], present: [], clock: '', goals: '', stats: [], actor: '', links: [], moods: [], memories: [], places: [], decisions: [], warn: [], quests: [] }; }
}
export function saveRpState(st) { try { localStorage.setItem(STATE_KEY(), JSON.stringify({ status: String(st.status || '').slice(0, 160), inv: (st.inv || []).slice(0, 30).map(x => String(x).slice(0, 60)), present: (st.present || []).slice(0, 12).map(x => String(x).slice(0, 80)), clock: String(st.clock || '').slice(0, 60), goals: String(st.goals || '').slice(0, 160), stats: (st.stats || []).slice(0, 20).map(x => String(x).slice(0, 80)), actor: String(st.actor || '').slice(0, 40), links: (st.links || []).slice(0, 20).map(x => String(x).slice(0, 100)), moods: (st.moods || []).slice(0, 12).map(x => String(x).slice(0, 80)), memories: (st.memories || []).slice(0, 30).map(x => String(x).slice(0, 160)), places: (st.places || []).slice(0, 12).map(x => String(x).slice(0, 120)), decisions: (st.decisions || []).slice(-30).map(x => String(x).slice(0, 160)), warn: (st.warn || []).slice(0, 6).map(x => String(x).slice(0, 200)), quests: (st.quests || []).slice(0, 20).map(x => String(x).slice(0, 160)) })); } catch { /* ignore */ } }
export const SCENE_LINE = 'Задания гильдии и квесты записывай в state.quests короткими строками (например «Собрать 5 мхов на дюнах — награда 20 монет»), а закрытые убирай или отмечай «выполнено». Если твой ответ противоречит журналу выборов или карте сцены, укажи это коротко в state.warn (например «Зайна уже ушла из таверны»), а не молча переписывай. Каждый персонаж говорит по-своему: в state.memories можно записать его манеру речи, например «Зайна — речь: коротко, сухо». Если персонаж стал свидетелем события, пиши в memories «видел: …» с его именем. Карта сцены: в state.places записывай, где находятся персонажи, например «Таверна: Элайна, Зайна». Персонажи не телепортируются: переход между местами описывай в тексте. Ключевые выборы пользователя (что он решил, кому доверился, что сжёг) записывай в state.decisions короткими строками и учитывай их позже.';
export const RP_CORE_OPTIONS = ['Продолжить', 'Спросить, что делать', 'Промолчать'];
export const CAST_LINE = 'Если в сцене появился новый значимый персонаж с именем, добавь его в state.newCast одной строкой «Имя: характер и манера речи». Не добавляй безымянных статистов и тех, кто уже есть в составе.';
export const RP_OPTIONS_LINE = 'В поле options дай 2-4 новых варианта ответа по текущей сцене (до 80 символов каждый). Базовые варианты «Продолжить», «Спросить, что делать», «Промолчать» не повторяй: они есть в кнопках РП.';
export const CHARACTER_LINE = 'Инвентарь ведём с количеством: в state.inv пиши «монетки SP ×120», «зелье ×3», а не только название. Персонажи: отношения между ними (поле state.links, вида «Элайна → Зайна: доверие +2»), настроение каждого (state.moods, вида «Зайна: раздражена») и память (state.memories — что каждый персонаж видел или слышал сам). Персонаж не знает того, чего не видел, и не говорит о секретах, пока отношения не достигли нужного уровня. Скрытые параметры указывай с именем персонажа, например «Элайна — здоровье: 8/10», а фракции — как «Гильдия — репутация: 3». Раны и усталость из прошлых ходов учитывай в следующих репликах этого персонажа. У каждого персонажа свои цели и страхи (вида «Зайна — хочет: ..., боится: ...»), и они влияют на его выбор. Недовольство решением пользователя персонаж показывает в реплике и в настроении. Отношения идут по этапам: знакомые → союзники → доверяют; при переходе на новый этап дай небольшую награду или новый поворот.';
export function stateLine(st) { return `${(st.places || []).length ? `Карта сцены (кто где): ${st.places.join('; ')}. ` : ''}${(st.decisions || []).length ? `Ключевые выборы пользователя, которые нельзя забывать: ${st.decisions.join('; ')}. ` : ''}${st.actor ? `Сейчас действует: ${st.actor}. Описывай действия именно этого персонажа, остальных не трогай, пока пользователь не переключит. ` : ''}Скрытые параметры персонажа (ИИ ведёт их сам и меняет по ходу сюжета, например здоровье, мана, репутация, отношение фракций, удача): ${(st.stats || []).length ? st.stats.join(', ') : 'не заданы, придумай подходящие и запиши в state.stats'}. Состояние персонажа: ${st.status || 'не задано'}. Инвентарь: ${st.inv.length ? st.inv.join(', ') : 'пусто'}. Кто в сцене: ${(st.present || []).length ? st.present.join(', ') : 'не задано'}. Игровое время: ${st.clock || 'не задано'}. Цели персонажа: ${st.goals || 'не заданы'}. В JSON добавь поле "state": {"status":"состояние персонажа одной фразой","inv":["предметы сейчас"],"present":["персонажи в сцене с краткой ролью"],"clock":"игровое время, например «день 2, вечер»","goals":"главная цель персонажа сейчас"}, если что-то изменилось; иначе не добавляй.`; }

// Save points: snapshots of the chat that can be restored
const SAVES_KEY = () => profileKey('booru-ai-rp-saves');
export function loadSavePoints() {
  try { const l = JSON.parse(localStorage.getItem(SAVES_KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.id && Array.isArray(x.messages)) : []; } catch { return []; }
}
export function addSavePoint(snap) {
  const point = { id: 'p' + Date.now().toString(36), at: Date.now(), ...snap };
  try { localStorage.setItem(SAVES_KEY(), JSON.stringify([...loadSavePoints(), point].slice(-5))); } catch { /* ignore */ }
  return point;
}
export function removeSavePoint(id) { try { localStorage.setItem(SAVES_KEY(), JSON.stringify(loadSavePoints().filter(p => p.id !== id))); } catch { /* ignore */ } }

// Notes the character leaves between sessions
const NOTE_KEY = () => profileKey('booru-ai-rp-note');
export function loadRpNote() { try { return localStorage.getItem(NOTE_KEY()) || ''; } catch { return ''; } }
export function saveRpNote(t) { try { if (t) localStorage.setItem(NOTE_KEY(), String(t).slice(0, 300)); else localStorage.removeItem(NOTE_KEY()); } catch { /* ignore */ } }

// Time passing
export const TIME_CHIPS = [
  { id: 'h', label: '⏳ +час', text: 'прошёл час' },
  { id: 'd', label: '⏳ +день', text: 'прошёл день' },
  { id: 'w', label: '⏳ +неделя', text: 'прошла неделя' },
];
export function timeMessage(text) { return `Прошло время: ${text}. Учти это в сцене: еда, усталость, новости, состояние персонажа.`; }

// Chronicle: chapters written by the AI from the scene, kept per chat
const CHRON_KEY = () => profileKey('booru-ai-chronicle');
export function loadChronicle() {
  try { const l = JSON.parse(localStorage.getItem(CHRON_KEY()) || '[]'); return Array.isArray(l) ? l.filter(c => c && c.id && c.text) : []; } catch { return []; }
}
export function addChapter(text, kind = 'chapter') {
  const c = { id: 'c' + Date.now().toString(36), at: Date.now(), kind: kind === 'diary' ? 'diary' : 'chapter', text: String(text || '').slice(0, 3000) };
  try { localStorage.setItem(CHRON_KEY(), JSON.stringify([...loadChronicle(), c].slice(-30))); } catch { /* ignore */ }
  return c;
}
export function toggleStar(id) { try { localStorage.setItem(CHRON_KEY(), JSON.stringify(loadChronicle().map(c => c.id === id ? { ...c, star: !c.star } : c))); } catch { /* ignore */ } }
export function removeChapter(id) { try { localStorage.setItem(CHRON_KEY(), JSON.stringify(loadChronicle().filter(c => c.id !== id))); } catch { /* ignore */ } }
export const DIARY_SYSTEM = 'Ты пишешь личный дневник персонажа ролевой истории от первого лица, по-русски: 80–150 слов, живо, с его чувствами и мыслями о последних событиях. Не выдумывай того, чего не было.';
export const CHRONICLE_SYSTEM = 'Ты летописец ролевой истории. По конспекту сцены и последним репликам напиши одну главу летописи по-русски: 150–250 слов, от третьего лица, в литературном стиле, без списков и без обращения к читателю. Не добавляй события, которых не было.';
export const GAME_PROMPTS = {
  riddle: 'Загадай мне загадку по текущей сцене. Ответ не раскрывай, пока я сам не попрошу или не напишу «сдаюсь». Подсказки давай по одной, по моему запросу.',
  guess: 'Давай сыграем: ты придумываешь персонажа и даёшь подсказки по одной за ход (внешность, характер, привычка). Не называй имя, пока я не напишу «сдаюсь». Первую подсказку дай сейчас.',
};

// RP settings from the AI settings: genre, tone, endings, saved locations
const PREFS_KEY = () => profileKey('booru-ai-rp-prefs');
export const RP_GENRES = ['', 'хоррор', 'романтика', 'приключения', 'комедия', 'детектив', 'гильдия'];
export const RP_TONES = ['очень мягкий', 'мягкий', 'нейтральный', 'резкий', 'очень резкий'];
export const RP_SPEECH = [
  { id: '', label: 'обычная' },
  { id: 'short', label: 'короткими фразами', line: 'Говори короткими, рублеными фразами.' },
  { id: 'ornate', label: 'витиевато', line: 'Говори витиевато, высоким стилем, с образами.' },
  { id: 'slang', label: 'сленгом', line: 'Говори разговорным языком, с сленгом и лёгкой иронией.' },
];
export function loadRpPrefs() {
  try {
    const o = JSON.parse(localStorage.getItem(PREFS_KEY()) || 'null') || {};
    return {
      genre: RP_GENRES.includes(o.genre) ? o.genre : '',
      tone: Number.isInteger(o.tone) && o.tone >= 1 && o.tone <= 5 ? o.tone : 3,
      endings: !!o.endings,
      locations: Array.isArray(o.locations) ? o.locations.map(String).filter(Boolean).slice(0, 12) : [],
      dialogOnly: !!o.dialogOnly,
      speech: RP_SPEECH.some(x => x.id === o.speech) ? o.speech : '',
      taboo: String(o.taboo || '').slice(0, 200),
      thoughts: !!o.thoughts,
      userName: String(o.userName || '').trim().slice(0, 40),
      pov: o.pov === 'first' || o.pov === 'third' ? o.pov : '',
      partner: String(o.partner || '').slice(0, 800),
      cast: Array.isArray(o.cast) ? o.cast.map(x => String(x).slice(0, 1200)).filter(Boolean).slice(0, 20) : [],
      authorNote: String(o.authorNote || '').slice(0, 2400),
      influence: Number.isInteger(o.influence) && o.influence >= 1 && o.influence <= 5 ? o.influence : 5,
      magic: o.magic !== false,
      ext: { letters: o.ext?.letters !== false, move: o.ext?.move !== false, tick: o.ext?.tick !== false, hints: o.ext?.hints !== false, shared: o.ext?.shared !== false },
      guide: String(o.guide || '').slice(0, 600),
      idleMin: [0, 5, 15, 30, 60].includes(o.idleMin) ? o.idleMin : 0,
      checkEveryH: [0, 1, 6, 24].includes(o.checkEveryH) ? o.checkEveryH : 0,
      artEvery: [0, 1, 3, 5].includes(o.artEvery) ? o.artEvery : 1,
    };
  } catch { return { genre: '', tone: 3, endings: false, locations: [], dialogOnly: false, speech: '', taboo: '', thoughts: false, userName: '', pov: '', partner: '', cast: [], authorNote: '', idleMin: 0, checkEveryH: 0, artEvery: 1 }; }
}
export function saveRpPrefs(p) { try { localStorage.setItem(PREFS_KEY(), JSON.stringify(p)); } catch { /* ignore */ } }
export function rpPrefsLines(p) {
  const out = [];
  if (p.genre) out.push(`Жанр истории: ${p.genre}.`);
  if (p.genre === 'гильдия') out.push(GUILD_LINE);
  out.push(`Тон ответов: ${RP_TONES[p.tone - 1]}.`);
  const sp = RP_SPEECH.find(x => x.id === p.speech);
  if (sp && sp.line) out.push(sp.line);
  if (p.userName) out.push(`Обращайся к пользователю по имени: ${p.userName}.`);
  if (p.pov === 'first') out.push('Рассказывай от первого лица персонажа.');
  if (p.pov === 'third') out.push('Описания ведутся от третьего лица.');
  if (p.thoughts) out.push('Мысли персонажа пиши в круглых скобках отдельно от реплик.');
  if (p.guide) out.push(`Пожелания пользователя к ведению истории (выполняй): ${p.guide}`);
  if (p.cast && p.cast.length) out.push(`В сцене также участвуют персонажи, которых тоже играешь, каждый со своим характером: ${p.cast.join(' | ')}. Когда пользователь переключает персонажа, говори и действуй за того, на кого переключили.`);
  if (p.partner) out.push(`В сцене также участвует второй персонаж, которого тоже играешь: ${p.partner}`);
  if (p.authorNote) out.push(`Заметки автора (учитывай при ответах): ${p.authorNote}`);
  const dict = loadDict();
  if (dict) out.push(`Словарь имён и мест (держись этих написаний): ${dict}`);
  if (p.taboo) out.push(`Не затрагивай в сцене и не вводи без моего запроса: ${p.taboo}.`);
  if (p.dialogOnly) out.push('Пиши только реплики персонажа, без описаний обстановки и действий.');
  if (p.endings) out.push('Когда сцена подходит к развязке, предложи концовку в "options", начав вариант с «Финал:».');
  return out.join('\n');
}

// Choices the user made from the offered options: the character remembers them
const CHOICE_KEY = () => profileKey('booru-ai-rp-choices');
export function loadChoices() { try { const l = JSON.parse(localStorage.getItem(CHOICE_KEY()) || '[]'); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } }
export function addChoice(text) { try { localStorage.setItem(CHOICE_KEY(), JSON.stringify([...loadChoices(), String(text).slice(0, 120)].slice(-20))); } catch { /* ignore */ } }
export function choicesLine() { const c = loadChoices(); return c.length ? `Прошлые выборы пользователя из предложенных вариантов (учитывай их характер и последствия): ${c.join(' | ')}` : ''; }

// Name and place dictionary, made by the AI from the chat
const DICT_KEY = () => profileKey('booru-ai-rp-dict');
export function loadDict() { try { return localStorage.getItem(DICT_KEY()) || ''; } catch { return ''; } }
export function saveDict(t) { try { localStorage.setItem(DICT_KEY(), String(t || '').slice(0, 1500)); } catch { /* ignore */ } }
/** Adds new «Имя — кто» lines to the dictionary; an existing name is replaced, not duplicated. */
export function addDictLines(lines) {
  if (!lines || !lines.length) return;
  const key = l => l.split('—')[0].trim().toLowerCase();
  const rows = loadDict().split('\n').map(x => x.trim()).filter(Boolean);
  for (const line of lines) {
    const i = rows.findIndex(r => key(r) === key(line));
    if (i >= 0) rows[i] = line; else rows.push(line);
  }
  saveDict(rows.slice(-40).join('\n'));
}
export const DICT_SYSTEM = 'Выпиши из переписки имена персонажей и названия мест, которые в ней встречаются. По одной строке: «Имя — кто или что». Только то, что есть в тексте, ничего не выдумывай. Не больше 20 строк.';

// When the card was last checked against the replies
const CARDCHECK_KEY = () => profileKey('booru-ai-card-check-at');
export function cardCheckAt() { try { return Number(localStorage.getItem(CARDCHECK_KEY())) || 0; } catch { return 0; } }
export function setCardCheckAt(t) { try { localStorage.setItem(CARDCHECK_KEY(), String(t)); } catch { /* ignore */ } }

// Which RP chat button groups the user hid
export const RP_BUTTON_GROUPS = [
  { id: 'd20', label: 'Кубик d20' },
  { id: 'scen', label: 'Сценарии' },
  { id: 'chron', label: 'Глава и дневник, летопись' },
  { id: 'dict', label: 'Словарь' },
  { id: 'recap', label: 'Перескажи' },
  { id: 'turn', label: 'Поворот' },
  { id: 'stuck', label: 'Тупик' },
  { id: 'hook', label: 'Крючок' },
  { id: 'tone', label: 'Мрачнее / светлее' },
  { id: 'react', label: 'Реакции (смех, злость…)' },
  { id: 'sound', label: 'Звуковые метки ([шёпот]…)' },
  { id: 'game', label: 'Загадка и угадай персонажа' },
  { id: 'time', label: 'Время: +час, +день, +неделя' },
  { id: 'scene', label: 'Смена сцены: ночь, дождь…' },
  { id: 'save', label: 'Точка сохранения и откат' },
  { id: 'art', label: 'Вид персонажа' },
  { id: 'actor', label: 'Переключение персонажа (кто действует сейчас)' },
  { id: 'msg', label: 'Что было, другой вариант, переделать, править, иллюстрация, поиск' },
];
const HIDDEN_KEY = () => profileKey('booru-ai-rp-hidden');
export function loadRpHidden() { try { const l = JSON.parse(localStorage.getItem(HIDDEN_KEY()) || '[]'); return Array.isArray(l) ? l.map(String) : []; } catch { return []; } }
export function saveRpHidden(list) { try { localStorage.setItem(HIDDEN_KEY(), JSON.stringify(list)); } catch { /* ignore */ } }

// Scene change chips
export const SCENE_CHIPS = [
  { id: 'night', label: '🌙 ночь', text: 'ночь' },
  { id: 'rain', label: '🌧 дождь', text: 'дождь' },
  { id: 'morning', label: '☀️ утро', text: 'утро' },
  { id: 'place', label: '🚪 другое место', text: 'другое место' },
];
export function sceneMessage(text) { return `Время и место сменились: ${text}. Опиши переход и новую обстановку.`; }

// Start scenarios
export const BUILT_IN_SCENARIOS = [
  { id: 'b-school', title: 'Школа', desc: 'Вечер после уроков, пустой класс.', prompt: 'Вы в старшей школе. Вечер после уроков, в пустом классе. Ты задержался и случайно встречаешь пользователя.' },
  { id: 'b-office', title: 'Офис', desc: 'Поздно в офисе, срочный проект.', prompt: 'Поздний вечер в офисе. Срочный проект горит, а вы единственные, кто ещё не ушёл домой.' },
  { id: 'b-fantasy', title: 'Таверна', desc: 'Фэнтези, дорожная таверна.', prompt: 'Дождливый вечер в придорожной таверне. Ты сидишь за столом у камина, и в дверь входит пользователь, промокший до нитки.' },
  { id: 'b-detective', title: 'Детектив', desc: 'Расследование в старом особняке.', prompt: 'Старый особняк, ночь, свет в одном окне. Вы пришли вместе расследовать пропажу, и ни один из вас не уверен в другом.' },
];

export function loadScenarios() {
  try { const l = JSON.parse(localStorage.getItem(SCEN_KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.id && x.title && x.prompt) : []; } catch { return []; }
}
function storeScenarios(list) { try { localStorage.setItem(SCEN_KEY(), JSON.stringify(list.slice(-MAX_SCEN))); } catch { /* ignore */ } }

export function allScenarios() { return [...BUILT_IN_SCENARIOS, ...loadScenarios()]; }

export function saveScenario({ title, desc, prompt }) {
  const t = String(title || '').trim().slice(0, 40);
  const p = String(prompt || '').trim().slice(0, 800);
  if (!t || !p) return null;
  const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: t, desc: String(desc || '').trim().slice(0, 120), prompt: p };
  storeScenarios([...loadScenarios(), s]);
  return s;
}
export function deleteScenario(id) { storeScenarios(loadScenarios().filter(s => s.id !== id)); }

/** Reads the extra RP fields (rel, scenario) from a raw reply; ignores anything malformed. */
export function parseRpExtras(raw) {
  const text = String(raw || '');
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  let obj = null;
  if (s >= 0 && e > s) { try { obj = JSON.parse(text.slice(s, e + 1)); } catch { obj = null; } }
  if (!obj || typeof obj !== 'object') return { rel: 0, scenario: null, state: null, note: '', dict: [] };
  const rel = Math.min(10, Math.max(-10, Math.round(Number(obj.rel) || 0)));
  const sc = obj.scenario && typeof obj.scenario === 'object' ? obj.scenario : null;
  const scenario = sc && typeof sc.title === 'string' && typeof sc.prompt === 'string' ? { title: sc.title, desc: sc.desc, prompt: sc.prompt } : null;
  const state = obj.state && typeof obj.state === 'object' ? { newCast: Array.isArray(obj.state.newCast) ? obj.state.newCast.map(x => String(x).slice(0, 1200)).filter(Boolean) : [], quests: Array.isArray(obj.state.quests) ? obj.state.quests.map(String) : [], warn: Array.isArray(obj.state.warn) ? obj.state.warn.map(String) : [], places: Array.isArray(obj.state.places) ? obj.state.places.map(String) : [], decisions: Array.isArray(obj.state.decisions) ? obj.state.decisions.map(String) : [], links: Array.isArray(obj.state.links) ? obj.state.links.map(String) : [], moods: Array.isArray(obj.state.moods) ? obj.state.moods.map(String) : [], memories: Array.isArray(obj.state.memories) ? obj.state.memories.map(String) : [], status: String(obj.state.status || ''), bars: parseBarOps(obj.state.bars), inv: Array.isArray(obj.state.inv) ? obj.state.inv.map(String) : [], present: Array.isArray(obj.state.present) ? obj.state.present.map(String) : [], clock: String(obj.state.clock || ''), goals: String(obj.state.goals || ''), stats: Array.isArray(obj.state.stats) ? obj.state.stats.map(String) : [] } : null;
  const note = typeof obj.note === 'string' ? obj.note.trim().slice(0, 300) : '';
  const dict = Array.isArray(obj.dict) ? obj.dict.filter(x => typeof x === 'string' && x.includes('—')).map(x => x.trim().slice(0, 120)).slice(0, 5) : [];
  return { rel, scenario, state, note, dict };
}

// Likes: a reply the user liked, with the reason. Future RP replies copy the spirit, not the wording.
const LIKES_KEY = 'booru-ai-likes';
export function loadLikes() {
  try { const a = JSON.parse(localStorage.getItem(LIKES_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function dislikeLine() {
  const d = loadLikes().filter(x => String(x.why || '').startsWith('не понравилось')).slice(-4);
  if (!d.length) return '';
  return 'Пользователю НЕ понравилось (учитывай, этого не предлагай): ' + d.map(x => x.why.replace(/^не понравилось:\s*/, '') + ' (арт: «' + x.say + '»)').join('; ') + '.\n';
}
export function addLike(say, why) {
  const list = [...loadLikes(), { say: String(say || '').slice(0, 200), why: String(why || '').slice(0, 200), at: Date.now() }].slice(-15);
  try { localStorage.setItem(LIKES_KEY, JSON.stringify(list)); } catch { /* storage full */ }
  return list;
}
export function likesLine() {
  const l = loadLikes().filter(x => !String(x.why || '').startsWith('не понравилось'));
  if (!l.length) return '';
  const parts = l.slice(-6).map(x => (x.why ? x.why : 'понравилось') + ' (например: «' + x.say + '»)');
  return 'Пользователю нравилось: ' + parts.join('; ') + '. Держись такого духа, но каждый ответ пиши по-новому: не повторяй фразы, приёмы и концовки из прошлых ответов.';
}

// The user's own notes from the RP book: the AI reads them, never edits them.
export function userNotesLine() {
  try { const n = (localStorage.getItem('booru-ai-rp-usernotes') || '').trim(); return n ? 'Заметки пользователя для сцены (учитывай, но не пересказывай дословно): ' + n.slice(0, 1500) : ''; } catch { return ''; }
}

// RP book extras kept on this device: equipment, bestiary, shop, bookmarks.
const jget = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch { return fallback; } };
const jset = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full */ } };
export const EQUIP_SLOTS = [['weapon', 'Оружие'], ['armor', 'Броня'], ['accessory', 'Аксессуар']];
export const loadEquip = () => ({ weapon: '', armor: '', accessory: '', ...jget('booru-ai-rp-equip', {}) });
export const saveEquip = v => jset('booru-ai-rp-equip', v);
export const loadBestiary = () => (Array.isArray(jget('booru-ai-rp-bestiary', [])) ? jget('booru-ai-rp-bestiary', []) : []);
export const saveBestiary = v => jset('booru-ai-rp-bestiary', v.slice(0, 60));
export const loadShop = () => (Array.isArray(jget('booru-ai-rp-shop', [])) ? jget('booru-ai-rp-shop', []) : []);
export const saveShop = v => jset('booru-ai-rp-shop', v.slice(0, 40));
export const loadPinned = () => (Array.isArray(jget('booru-ai-rp-pinned', [])) ? jget('booru-ai-rp-pinned', []) : []);
export const savePinned = v => jset('booru-ai-rp-pinned', v.slice(0, 10));
// Equipment and bestiary go into the RP prompt, so the story respects what is worn and known.
export const loadWeather = () => { try { return localStorage.getItem('booru-ai-rp-weather') || ''; } catch { return ''; } };
export const saveWeather = v => { try { localStorage.setItem('booru-ai-rp-weather', String(v || '').slice(0, 160)); } catch { /* ignore */ } };
// Magic sheet: active skills and stats the AI must respect (per chat profile)
const MAGIC_KEY = () => profileKey('booru-ai-rp-magic');
const clampStat = (v, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(10, Math.max(1, Math.round(n))) : d; };
export function loadMagic() {
  try {
    const o = JSON.parse(localStorage.getItem(MAGIC_KEY()) || 'null') || {};
    return {
      skills: Array.isArray(o.skills) ? o.skills.map(x => String(x).slice(0, 60)).slice(0, 12) : [],
      charisma: clampStat(o.charisma, 5),
      power: clampStat(o.power, 5),
      fear: String(o.fear || '').slice(0, 200),
    };
  } catch { return { skills: [], charisma: 5, power: 5, fear: '' }; }
}
export function saveMagic(m) { try { localStorage.setItem(MAGIC_KEY(), JSON.stringify(m)); } catch { /* storage full or blocked */ } }
export function magicLine() {
  if (!loadRpPrefs().magic) return '';
  const m = loadMagic();
  return `Магия и характеристики персонажа (ведёшь по ним сам, учитывай в боях, переговорах и реакциях): активные скиллы: ${m.skills.length ? m.skills.join(', ') : 'нет'}. Харизма ${m.charisma}/10 — влияет на переговоры и отношение NPC. Сила против торговца ${m.power}/10: 5 — равный торговцу, выше — персонаж сильнее и может давить на цену, ниже — торговец сильнее. Страх персонажа: ${m.fear || 'нет'} — показывай его в сценах, где он важен. Не придумывай новых скиллов, если игрок не добавил их сам.\n`;
}

// Item helpers: "name ×N" format
export function itemBase(x) { return String(x).replace(/×\s*\d+\s*$/, '').trim(); }
export function itemQty(x) { const m = String(x).match(/×\s*(\d+)/); return m ? Number(m[1]) : 1; }
export function takeFromInv(inv, name, n) {
  let left = n;
  const key = String(name).toLowerCase();
  const out = [];
  for (const x of inv) {
    if (left > 0 && itemBase(x).toLowerCase() === key) {
      const q = itemQty(x);
      const use = Math.min(q, left);
      left -= use;
      const rest = q - use;
      if (rest > 0) out.push(rest > 1 ? `${itemBase(x)} ×${rest}` : itemBase(x));
    } else out.push(x);
  }
  return out;
}
// Price of the next purchase: starts at base, each purchase +10% (rounded)
export function upgradeCost(base, level) {
  let c = Math.max(1, Math.round(base));
  for (let i = 0; i < level; i++) c = Math.round(c * 1.1);
  return c;
}
const UPG_KEY = () => profileKey('booru-ai-rp-upgrades');
export function loadUpgrades() {
  try {
    const o = JSON.parse(localStorage.getItem(UPG_KEY()) || '[]');
    return Array.isArray(o) ? o.slice(0, 12).map(u => ({
      name: String(u.name || '').slice(0, 60),
      bonus: Math.max(0, Math.round(Number(u.bonus) || 0)),
      currency: String(u.currency || '').slice(0, 60),
      base: Math.max(1, Math.round(Number(u.base) || 1)),
      level: Math.max(0, Math.round(Number(u.level) || 0)),
    })) : [];
  } catch { return []; }
}
export function saveUpgrades(list) { try { localStorage.setItem(UPG_KEY(), JSON.stringify(list)); } catch { /* ignore */ } }
const NOCOUNT_KEY = () => profileKey('booru-ai-rp-nocount');
export function loadNoCount() {
  try { const o = JSON.parse(localStorage.getItem(NOCOUNT_KEY()) || '[]'); return Array.isArray(o) ? o.map(x => String(x).toLowerCase()) : []; } catch { return []; }
}
export function saveNoCount(list) { try { localStorage.setItem(NOCOUNT_KEY(), JSON.stringify(list)); } catch { /* ignore */ } }

// Resources with current/max (mana, HP...): the user edits them, the AI only reads them
const BARS_KEY = () => profileKey('booru-ai-rp-bars');
export function loadBars() {
  try {
    const o = JSON.parse(localStorage.getItem(BARS_KEY()) || '[]');
    return Array.isArray(o) ? o.slice(0, 12).map(b => {
      const max = Math.min(1000000000, Math.max(1, Math.round(Number(b.max)) || 1));
      const cur = Math.min(max, Math.max(0, Math.round(Number(b.cur)) || 0));
      return { name: String(b.name || '').slice(0, 40), cur, max };
    }) : [];
  } catch { return []; }
}
export function saveBars(list) { try { localStorage.setItem(BARS_KEY(), JSON.stringify(list)); } catch { /* ignore */ } }
// AI resource operations: {name, spend} or {name, restore}, arithmetic done here, not by the model
export function parseBarOps(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(b => ({
    name: String(b && b.name || '').trim().slice(0, 40),
    spend: Math.max(0, Math.round(Number(b && b.spend) || 0)),
    restore: Math.max(0, Math.round(Number(b && b.restore) || 0)),
    max: Math.max(0, Math.round(Number(b && b.max) || 0)),
  })).filter(b => b.name && (b.spend || b.restore || b.max)).slice(0, 12);
}
export function applyBarOps(ops) {
  const bars = loadBars();
  const failed = [];
  for (const op of ops) {
    const i = bars.findIndex(b => b.name.toLowerCase() === op.name.toLowerCase());
    if (i < 0) {
      if (op.max > 0 && bars.length < 12) bars.push({ name: op.name, max: Math.min(1000000000, op.max), cur: Math.min(1000000000, op.max) });
      continue;
    }
    const b = bars[i];
    if (op.spend) {
      if (op.spend > b.cur) failed.push(`${b.name}: есть ${b.cur}, нужно ${op.spend}`);
      else b.cur -= op.spend;
    }
    if (op.restore) b.cur = Math.min(b.max, b.cur + op.restore);
  }
  saveBars(bars);
  return { failed };
}
// What the AI sees about the backpack, upgrades and resources (read-only for the AI)
export function inventoryLine() {
  const inv = loadRpState().inv || [];
  const nc = loadNoCount();
  const cap = Number(localStorage.getItem('booru-ai-rp-invcap')) || 100;
  const ups = loadUpgrades();
  const bonus = ups.reduce((s, u) => s + u.level * u.bonus, 0);
  const counted = inv.filter(x => !nc.includes(itemBase(x).toLowerCase())).reduce((s, x) => s + itemQty(x), 0);
  let out = `Рюкзак: ${counted} из ${cap + bonus} (предметы, помеченные «не в рюкзак», не считаются). `;
  if (ups.length) out += `Таблица улучшений: ${ups.map(u => `${u.name}: куплено ${u.level}, +${u.bonus} к вместимости за покупку, следующая стоит ${upgradeCost(u.base, u.level)} ${u.currency}`).join('; ')}. `;
  const bars = loadBars();
  if (bars.length) out += `Ресурсы персонажа (${bars.map(b => `${b.name} ${b.cur}/${b.max}`).join(', ')}): ты можешь тратить и восстанавливать ресурсы сам: в state.bars пиши [{"name":"мана","spend":500}] или {"name":"мана","restore":200}, числа не пересчитывай, код сам вычтет. Перед заклинанием или действием, которое что-то стоит, сам оцени стоимость по описанию навыка и проверь, хватает ли ресурса. Если не хватает, не списывай и опиши, что не получилось. В тексте сцены одной фразой назови стоимость и остаток, например «заклинание стоит 500 маны, осталось 28000». Если ресурсы не менялись, state.bars не добавляй. `;
  return out + '\n';
}

// Taste list kept in the book: what the user likes (the AI reads it)
const TASTE_KEY = () => profileKey('booru-ai-taste');
export function loadTaste() {
  try { const o = JSON.parse(localStorage.getItem(TASTE_KEY()) || '[]'); return Array.isArray(o) ? o.map(x => String(x).slice(0, 160)).filter(Boolean).slice(0, 40) : []; } catch { return []; }
}
export function saveTaste(list) { try { localStorage.setItem(TASTE_KEY(), JSON.stringify(list)); } catch { /* ignore */ } }
export function tasteLine() {
  const t = loadTaste();
  return t.length ? `Что нравится пользователю (список из книги, учитывай при описаниях и подборе, но не навязывай): ${t.join('; ')}.\n` : '';
}

// The user's own character: the AI adapts tone and manner to it
const ME_KEY = () => profileKey('booru-ai-me-char');
export function loadMeChar() { try { return String(localStorage.getItem(ME_KEY()) || '').slice(0, 600); } catch { return ''; } }
export function saveMeChar(text) { try { localStorage.setItem(ME_KEY(), String(text || '').slice(0, 600)); } catch { /* ignore */ } }
export function meCharLine() {
  const learned = loadLearnedMe();
  const op = loadOpinion();
  const t = [loadMeChar().trim(), op ? 'Мнение ИИ о характере: ' + op : '', learned.length ? 'Наблюдения ИИ: ' + learned.join('; ') : ''].filter(Boolean).join('. ');
  return t ? `О характере пользователя (подстраивай тон, манеру и длину ответов под него, но не перечисляй это вслух): ${t}.\n` : '';
}

// Observations the AI writes about the user's manner (kept per profile, editable in settings)
const LEARN_KEY = () => profileKey('booru-ai-me-learned');
export function loadLearnedMe() {
  try { const o = JSON.parse(localStorage.getItem(LEARN_KEY()) || '[]'); return Array.isArray(o) ? o.map(x => String(x).slice(0, 160)).filter(Boolean).slice(-30) : []; } catch { return []; }
}
export function addLearnedMe(items) {
  const cur = loadLearnedMe();
  const fresh = items.filter(x => !cur.includes(x));
  if (!fresh.length) return;
  try { localStorage.setItem(LEARN_KEY(), JSON.stringify([...cur, ...fresh].slice(-30))); } catch { /* ignore */ }
}
const OPINION_KEY = () => profileKey('booru-ai-me-opinion');
export function loadOpinion() { try { return String(localStorage.getItem(OPINION_KEY()) || '').slice(0, 600); } catch { return ''; } }
export function saveOpinion(text) { try { localStorage.setItem(OPINION_KEY(), String(text || '').slice(0, 600)); } catch { /* ignore */ } }
export function saveLearnedMe(list) { try { localStorage.setItem(LEARN_KEY(), JSON.stringify(list.slice(-30))); } catch { /* ignore */ } }
export function meLearnLine() {
  return 'Наблюдай за манерой пользователя: если заметил устойчивую черту (тон, юмор, длину сообщений, любимые слова), добавь одну короткую запись в поле me. Не записывай здоровье, отношения, политику, сексуальные темы, личные обстоятельства и разовое настроение. Если ничего устойчивого нет, me — пустой массив. Раз в несколько ответов обновляй meOpinion: короткое мнение о характере пользователя, до 600 символов, переписывай его целиком с учётом новых наблюдений.\n';
}

// How much the AI drives the story (1 = the user leads, 5 = the AI leads most of it)
const INFLUENCE_LINES = {
  1: 'Пользователь ведёт сюжет: ты описываешь мир, NPC и реакции, но не продвигаешь события сам.',
  2: 'Пользователь ведёт сюжет: ты описываешь мир и реакции, изредка предлагаешь повороты.',
  3: 'Сюжет ведёте вместе: ты часто продвигаешь события, пользователь решает ключевые моменты.',
  4: 'Ты ведёшь сюжет большую часть: сам продвигаешь события и предлагаешь развитие, пользователь влияет на детали.',
  5: 'Ты ведёшь сюжет большую часть: сам продвигаешь события, задаёшь развитие и развязки; пользователь влияет немного, его решения меняют детали, но не весь ход истории.',
};
export function influenceLine() {
  const lvl = loadRpPrefs().influence || 5;
  return INFLUENCE_LINES[lvl] + '\n';
}

// Living-world options (each has its own switch in RP settings)
export function worldLine() {
  const e = loadRpPrefs().ext;
  const parts = [];
  if (e.letters) parts.push('Иногда персонажу приходит письмо или записка: пиши текст письма в тексте сцены, а предмет или подсказку добавляй в state.inv.');
  if (e.move) parts.push('Если персонаж переехал в другой город, смени задания в state.quests на городские и покажи новые места; задания прежнего города остаются в прошлом.');
  if (e.tick) parts.push('Если пользователь просит «Мир живёт», сделай ход мира без участия персонажа: новость, встреча или смена погоды, и коротко опиши это.');
  if (e.hints) parts.push('Если пользователь впервые использует механику (бросок d20, баф, рюкзак, бой), в конце ответа одной короткой строкой в скобках подскажи, как ей пользоваться.');
  if (e.shared) parts.push('Погода, время и новости мира общие для всех персонажей в составе, не заводи отдельную погоду для каждого.');
  return parts.length ? parts.join(' ') + '\n' : '';
}

export function bookLine() {
  const e = loadEquip();
  const weather = loadWeather();
  const sceneRules = 'Погода и сезон влияют на описания и на броски d20. Квесты со сроком пиши с пометкой (срок: день N) и напоминай о сроке, когда он близко. Тайные флаги ведём в state.memories с префиксом «скрыто:» — пользователю их не раскрывай, пока сцена сама не покажет.';
  const worn = EQUIP_SLOTS.filter(([k]) => e[k]).map(([k, l]) => `${l}: ${e[k]}`);
  const beasts = loadBestiary().slice(0, 20).map(b => b.name + (b.note ? ' (' + b.note + ')' : ''));
  const parts = [];
  if (worn.length) parts.push('Экипировка персонажа (учитывай её в бою и бросках): ' + worn.join('; ') + '.');
  if (beasts.length) parts.push('Известные монстры (пользователь их уже видел): ' + beasts.join('; ') + '.');
  if (weather) parts.push('Погода и сезон сейчас: ' + weather + '.');
  parts.push(sceneRules);
  return parts.join(' ');
}
