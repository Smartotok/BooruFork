// What the AI may change besides tag lists: a documented registry of
// recommendation settings plus the "if tag A then tag B" rules. Every value is
// validated here; the model never writes anything by itself.
import { RULE_KINDS, isValidRule, describeRule } from './tagRules.js';

const RATINGS = ['general', 'sensitive', 'questionable', 'explicit'];

export const SETTING_REGISTRY = {
  dislikeAutoAdvance: { where: 'settings', type: 'bool', label: 'После «не нравится» сразу листать дальше' },
  freezeRecommendations: { where: 'settings', type: 'bool', label: 'Заморозка: рекомендации не меняются от лайков' },
  onlyFavoriteAuthors: { where: 'settings', type: 'bool', label: 'Показывать только любимых авторов' },
  aiMode: { where: 'settings', type: 'bool', label: 'Полный режим ИИ (лента по вкусу, который видит ИИ)' },
  showWhyChips: { where: 'settings', type: 'bool', label: 'Плашка «почему этот пост»' },
  ratings: { where: 'settings', type: 'list', options: RATINGS, label: 'Рейтинги в ленте (general, sensitive, questionable, explicit)' },
  hideChildPosts: { where: 'prefs', type: 'bool', label: 'Скрывать арты с родителем (parent)' },
  hideRatedPosts: { where: 'settings', type: 'bool', label: 'Не показывать арты, которые уже оценены (лайк, дизлайк, избранное)' },
  blacklistPaused: { where: 'settings', type: 'bool', label: 'Временно выключить чёрный список' },
  offlineCache: { where: 'settings', type: 'bool', label: 'Офлайн-кеш: сохранять арты на телефон' },
  saveTraffic: { where: 'settings', type: 'bool', label: 'Экономия трафика' },
  syncDanbooruFavorites: { where: 'settings', type: 'bool', label: 'Каждое избранное дублировать в избранное на Danbooru' },
  onlyFavoriteTags: { where: 'settings', type: 'bool', label: 'Только любимые теги: в каждом арте есть хотя бы один любимый тег' },
  upvoteOnFavorite: { where: 'settings', type: 'bool', label: 'Ставить +1 на Danbooru при добавлении в избранное' },
  quietHours: { where: 'settings', type: 'bool', label: 'Тихие часы: ночью затемнение, без анимаций и автопрокрутки' },
  onlyNew: { where: 'settings', type: 'bool', label: 'Только новое: не показывать арты, виденные в любом профиле' },
  minScore: { where: 'settings', type: 'num', min: 0, max: 1000, label: 'Минимальный счёт арта (0 — выключено)' },
  historyLimit: { where: 'settings', type: 'num', min: 0, max: 1000, label: 'Сколько просмотренных помнить (0 — все)' },
  mediaType: { where: 'settings', type: 'media', options: ['images', 'videos', 'gifs'], label: 'Что показывать: список из images, videos, gifs' },
};

const TRUE = new Set([true, 'true', 1, '1', 'on', 'вкл']);
const FALSE = new Set([false, 'false', 0, '0', 'off', 'выкл']);

/** Normalizes one setSetting request, or returns null when it is not allowed. */
export function normalizeSetting(key, value) {
  const spec = SETTING_REGISTRY[key];
  if (!spec) return null;
  if (spec.type === 'bool') {
    if (TRUE.has(value)) return { key, value: true };
    if (FALSE.has(value)) return { key, value: false };
    return null;
  }
  if (spec.type === 'list') {
    const list = (Array.isArray(value) ? value : String(value || '').split(/[\s,]+/)).map(v => String(v).toLowerCase()).filter(v => spec.options.includes(v));
    return list.length ? { key, value: [...new Set(list)] } : null;
  }
  if (spec.type === 'num') {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? { key, value: Math.min(spec.max, Math.max(spec.min, n)) } : null;
  }
  if (spec.type === 'media') {
    const list = (Array.isArray(value) ? value : String(value || '').split(/[\s,]+/)).map(v => String(v).toLowerCase());
    const on = spec.options.filter(o => list.includes(o));
    return on.length ? { key, value: on } : null;
  }
  return null;
}

const clean = t => String(t || '').trim().toLowerCase().replace(/\s+/g, '_');

/** Raw model action -> validated config action, or null. */
export function normalizeConfigAction(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.type === 'setSetting') {
    const s = normalizeSetting(a.key, a.value);
    return s ? { type: 'setSetting', key: s.key, value: s.value } : null;
  }
  if (a.type === 'command') return normalizeCommand(a);
  if (a.type === 'addRule' || a.type === 'removeRule') {
    const rule = { kind: String(a.kind || ''), a: clean(a.a), b: clean(a.b) };
    if (!RULE_KINDS.some(k => k.id === rule.kind)) return null;
    if (!RULE_KINDS.find(k => k.id === rule.kind).needsB) rule.b = '';
    if (a.type === 'addRule' && !isValidRule(rule)) return null;
    if (a.type === 'removeRule' && !rule.a) return null;
    return { type: a.type, ...rule };
  }
  return null;
}

// App commands the AI may run: open a screen, switch a mode, act on the open art.
// Nothing here deletes data, resets the profile or touches keys and accounts.
export const COMMAND_ROUTES = {
  profile: ['/profile', 'Профиль'], settings: ['/profile/settings', 'Настройки'], taste: ['/profile/analytics', 'Ваши вкусы'],
  recommendations: ['/profile/recommendations', 'Рекомендации'], forYou: ['/profile/recommendations/for-you', 'Для вас'],
  collections: ['/profile/collections', 'Коллекции'], offline: ['/profile/offline', 'Офлайн'], search: ['/profile/search', 'Поиск по тегам'],
  likes: ['/likes', 'Лайки'], favorites: ['/favorites', 'Избранное'], history: ['/history', 'История'], profiles: ['/profile/profiles', 'Профили'],
  feed: ['/', 'Лента'],
};
const POST_COMMANDS = { postDownload: 'скачать этот арт', postFavorite: 'избранное для этого арта', postLike: 'лайк этому арту', postDislike: 'дизлайк этому арту', postLater: 'смотреть этот арт позже', postHideAuthor: 'скрыть автора этого арта' };
export const DANGER_COMMANDS = { clearHistory: 'очистить историю просмотров', resetRecommendations: 'сбросить рекомендации (профиль вкусов начнётся заново)' };
const GESTURES = ['doubleTap', 'swipeRight', 'swipeLeft', 'longPress'];
const GESTURE_VALUES = ['none', 'like', 'dislike', 'favorite', 'download', 'menu', 'ai', 'later', 'hideAuthor', 'next', 'previous'];

export function normalizeCommand(a) {
  const name = String(a.name || '');
  const value = a.value;
  if (name === 'navigate') return COMMAND_ROUTES[value] ? { type: 'command', name, value } : null;
  if (name === 'novelty') return ['familiar', 'balanced', 'new'].includes(value) ? { type: 'command', name, value } : null;
  if (name === 'noveltyCustom') {
    const [e, w] = String(value).split(/[,\s/]+/).map(Number);
    return Number.isFinite(e) && Number.isFinite(w) ? { type: 'command', name, value: [Math.max(0, Math.min(60, Math.round(e))), Math.max(0, Math.min(60, Math.round(w)))] } : null;
  }
  if (name === 'uiVersion') return ['v1', 'v2', 'tt'].includes(value) ? { type: 'command', name, value } : null;
  if (name === 'translateTags') return TRUE.has(value) ? { type: 'command', name, value: true } : FALSE.has(value) ? { type: 'command', name, value: false } : null;
  if (name === 'gesture') return GESTURES.includes(a.key) && GESTURE_VALUES.includes(value) ? { type: 'command', name, key: a.key, value } : null;
  if (DANGER_COMMANDS[name]) return { type: 'command', name, value: '', danger: true };
  if (POST_COMMANDS[name]) return { type: 'command', name, value: '' };
  return null;
}

export const CONFIG_TYPES = ['setSetting', 'addRule', 'removeRule', 'command'];

export function describeCommand(a) {
  if (a.name === 'navigate') return `📂 Открыть: ${COMMAND_ROUTES[a.value][1]}`;
  if (a.name === 'novelty') return `🎚 Подкрутка ленты: ${a.value}`;
  if (a.name === 'noveltyCustom') return `🎚 Свои проценты: соседние ${a.value[0]}%, случайные ${a.value[1]}%`;
  if (a.name === 'uiVersion') return `🎨 Интерфейс ${a.value}`;
  if (a.name === 'translateTags') return `🌐 Перевод тегов: ${a.value ? 'вкл' : 'выкл'}`;
  if (a.name === 'gesture') return `👆 Жест ${a.key}: ${a.value}`;
  if (DANGER_COMMANDS[a.name]) return `⚠️ ${DANGER_COMMANDS[a.name]} (спросит подтверждение)`;
  return `▶ ${POST_COMMANDS[a.name]}`;
}

export function describeConfigAction(a) {
  if (a.type === 'command') return describeCommand(a);
  if (a.type === 'setSetting') {
    const v = typeof a.value === 'boolean' ? (a.value ? 'включить' : 'выключить') : `= ${[].concat(a.value).join(', ')}`;
    return `⚙️ ${SETTING_REGISTRY[a.key].label}: ${v}`;
  }
  if (a.type === 'addRule') return `➕ Правило: ${describeRule(a)}`;
  return `➖ Убрать правило: ${a.b ? `${a.kind} «${a.a}» + «${a.b}»` : `${a.kind} «${a.a}»`}`;
}

/** Applies config actions. Returns { settingsPatch, prefsPatch, tagRules, summary }. */
export function applyConfigActions(actions, currentRules = []) {
  const settingsPatch = {};
  const prefsPatch = {};
  let rules = [...(currentRules || [])];
  const summary = [];
  const commands = [];
  for (const a of actions) {
    if (a.type === 'command') { commands.push(a); summary.push(describeCommand(a)); continue; }
    if (a.type === 'setSetting') {
      const out = SETTING_REGISTRY[a.key].type === 'media'
        ? { images: a.value.includes('images'), videos: a.value.includes('videos'), gifs: a.value.includes('gifs') }
        : a.value;
      if (SETTING_REGISTRY[a.key].where === 'prefs') prefsPatch[a.key] = out; else settingsPatch[a.key] = out;
      summary.push(describeConfigAction(a));
    } else if (a.type === 'addRule') {
      if (!rules.some(r => r.kind === a.kind && r.a === a.a && (r.b || '') === a.b)) rules.push({ kind: a.kind, a: a.a, b: a.b });
      summary.push(describeConfigAction(a));
    } else if (a.type === 'removeRule') {
      const before = rules.length;
      rules = rules.filter(r => !(r.kind === a.kind && r.a === a.a && (!a.b || (r.b || '') === a.b)));
      summary.push(before === rules.length ? `правило не найдено` : describeConfigAction(a));
    }
  }
  if (rules.length !== (currentRules || []).length || actions.some(a => a.type === 'addRule' || a.type === 'removeRule')) prefsPatch.tagRules = rules;
  return { settingsPatch, prefsPatch, tagRules: rules, summary, commands };
}

/** Text for the system prompt: what can be changed, with current values. */
/** The user's tag lists, so the AI can tidy them: add with more/like/dislike/block, remove with forget/unblock. */
export function describeTagLists(settings = {}, prefs = {}) {
  const list = (name, v) => `${name} (${Array.isArray(v) ? v.length : 0}): ${(Array.isArray(v) ? v : []).slice(0, 80).join(', ') || 'пусто'}`;
  return 'Теги пользователя. Добавлять: more/like/dislike/block/favoriteArtist. Убирать: {"type":"forget","tag":"..."} (из нравится, не нравится, очень нравится и любимых авторов) и {"type":"unblock","tag":"..."} (из чёрного списка). Чистить и менять можно, когда пользователь просит навести порядок, убрать лишнее или перенести тег.\n'
    + [list('Нравится', prefs.likedTags), list('Очень нравится', prefs.boostedTags), list('Не нравится', prefs.dislikedTags),
      list('Любимые авторы', prefs.favoriteArtists), list('Чёрный список', settings.blacklistTags)].join('\n');
}

export function describeRegistry(settings = {}, prefs = {}) {
  const lines = Object.entries(SETTING_REGISTRY).map(([key, spec]) => {
    if (spec.type === 'media') { const m = settings.mediaType || {}; return `- ${key} (список): ${spec.label}. Сейчас: ${JSON.stringify(spec.options.filter(o => m[o]))}`; }
    const cur = spec.where === 'prefs' ? (key === 'hideChildPosts' ? prefs[key] !== false : prefs[key]) : settings[key];
    return `- ${key} (${spec.type === 'bool' ? 'true/false' : spec.type === 'num' ? 'число' : 'список'}): ${spec.label}. Сейчас: ${JSON.stringify(cur)}`;
  });
  const kinds = RULE_KINDS.map(k => `${k.id} — ${k.label}${k.needsB ? ' (поля a и b)' : ' (поле a)'}`).join('; ');
  const rules = (prefs.tagRules || []).map(r => `${r.kind}: ${r.a}${r.b ? ' + ' + r.b : ''}`).join('; ') || 'нет';
  return `Настройки, которые можно менять действием {"type":"setSetting","key":"...","value":...}:\n${lines.join('\n')}\n`
    + `Правила по тегам: {"type":"addRule","kind":"...","a":"тег","b":"тег"} или {"type":"removeRule","kind":"...","a":"тег","b":"тег"}. Виды: ${kinds}. Пример «если этот персонаж, то нужен тот тег»: kind ifThen. В полях a и b несколько тегов: a~b — любой из них, a+b — все сразу (можно смешивать: a+b~c). Вид minOf: a — список тегов, b — минимум совпадений (число). Сейчас правила: ${rules}.\n`
    + 'Команды приложения: {"type":"command","name":"navigate","value":"' + Object.keys(COMMAND_ROUTES).join('|') + '"} (открыть экран), {"type":"command","name":"novelty","value":"familiar|balanced|new"}, {"type":"command","name":"noveltyCustom","value":"20,10"} (проценты соседних тем и случайного), {"type":"command","name":"uiVersion","value":"v1|v2"}, {"type":"command","name":"translateTags","value":true}, {"type":"command","name":"gesture","key":"doubleTap|swipeRight|swipeLeft|longPress","value":"' + GESTURE_VALUES.join('|') + '"}, и по текущему арту: ' + Object.keys(POST_COMMANDS).join(', ') + ' (name, value пустое). Опасные команды (спросят подтверждение у пользователя): ' + Object.keys(DANGER_COMMANDS).join(', ') + '. Ключи и аккаунты трогать нельзя.\n'
    + 'Меняй настройки, правила и команды только по явной просьбе пользователя.\n'
    + describeTagLists(settings, prefs);
}
