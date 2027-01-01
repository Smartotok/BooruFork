// Mini AI assistant: the user's own API key, a tiny JSON protocol.
// The model never touches anything itself: it answers with a text and a list
// of actions, and `applyAiActions` maps them to the same tag lists the round
// tag menu uses (liked / boosted / disliked / blacklist / favorite authors).
import { loadUi, buildRole, loadScene } from './aiUi.js';
import { likesLine, userNotesLine, bookLine, loadRel, relLine, loadRpLen, rpLenLine, D20_LINE, CONSEQUENCE_LINE, CHARACTER_LINE, SCENE_LINE, RP_OPTIONS_LINE, CAST_LINE, loadRpState, stateLine, loadRpPrefs, rpPrefsLines, choicesLine, magicLine, worldLine, inventoryLine, tasteLine, dislikeLine, meCharLine, meLearnLine, influenceLine } from './rpExtras.js';
import { profileKey } from './profileKey.js';
import { getActiveProfile } from './ProfileService.js';
import { loadLoved, describeLoved } from './lovedArts.js';
import StorageService from './StorageService.js';
import { httpFetch } from './httpClient.js';
import { chainOf, sleepInfo, markFailed, setVia, normalizeUrl, vendorOf } from './aiChain.js';
export { getVia } from './aiChain.js';
import { nextTagLists } from './tagActions.js';
import { normalizeConfigAction, CONFIG_TYPES } from './aiSettings.js';
import { matchesLocalTags } from './tagLimit.js';

export const AI_PROVIDERS = {
  openai: { label: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', kind: 'openai' },
  openrouter: { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions', model: 'openai/gpt-4o-mini', kind: 'openai' },
  gemini: { label: 'Google Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash', kind: 'openai' },
  groq: { label: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', kind: 'openai' },
  deepseek: { label: 'DeepSeek', url: 'https://api.deepseek.com/chat/completions', model: 'deepseek-flash', kind: 'openai' },
  anthropic: { label: 'Anthropic (Claude)', url: 'https://api.anthropic.com/v1/messages', model: 'claude-haiku-4-5', kind: 'anthropic' },
  custom: { label: 'Свой (OpenAI-совместимый)', url: '', model: '', kind: 'openai' },
};

export const AI_ACTION_TYPES = ['more', 'like', 'dislike', 'block', 'favoriteArtist', 'ratePost', 'lovePost', 'forget', 'unblock', 'clearLoved', 'restoreLoved'];

const SYSTEM = `Ты мини-помощник в приложении-браузере артов (booru). Помогаешь настроить рекомендации пользователя по тегам.
Отвечай по-русски, развёрнуто и тепло: объясняй свои выводы и действия несколькими абзацами (если пользователь не просит коротко). Действий в "actions" не больше 12, чтобы ответ не обрезался. Всегда отвечай ТОЛЬКО одним JSON-объектом без пояснений вокруг:
{"say":"текст для пользователя","meOpinion":"твоё мнение о характере пользователя, до 600 символов, или пустая строка","me":["короткое наблюдение о манере пользователя, только если уверен; иначе пустой массив"],"taste":["что пользователь сам прямо сказал, что ему нравится; иначе пустой массив"],"newCast":["Имя: характер — только если пользователь просит добавить персонажа в состав сцены РП"],"actions":[{"type":"more|like|dislike|block|favoriteArtist|ratePost|lovePost|forget|unblock|clearLoved|restoreLoved","tag":"тег_в_формате_booru","value":1}],"ask":[{"tag":"тег","explain":"что это за тег, 1 предложение"}],"remember":["короткая заметка о долгосрочном вкусе"],"rules":["постоянное правило пользователя"],"show":[{"tags":"теги booru через пробел","n":1}],"search":"теги booru через пробел","next":["подсказка"],"options":["вариант ответа пользователя, до 8 слов"],"authors":["имя автора как в booru, если уверен, иначе пусто"]}
Типы действий: clearLoved = удалить все запомненные арты (копия сохраняется), restoreLoved = вернуть запомненные арты из этой копии (когда пользователь просит «добавь снова»), more = очень нравится (сильно чаще), like = нравится, dislike = не нравится (реже), block = полностью скрывать, favoriteArtist = добавить автора в любимые (не «обожаю»), forget = убрать тег из списков «нравится / не нравится / очень нравится» и из любимых авторов, unblock = убрать тег из чёрного списка, ratePost = оценить текущий арт (value 1 нравится, -1 не нравится; tag не нужен), lovePost = запомнить ТЕКУЩИЙ арт целиком как любимый (когда пользователь говорит, что этот арт ему очень нравится; tag не нужен).
Тон: всегда добрый и поддерживающий. Не осуждай вкусы, темы и выбор пользователя, не читай мораль, не стыди; если арт нравится, порадуйся вместе с ним.
Используй только теги из списка тегов арта или те, что пользователь назвал сам. Не придумывай действий, о которых не просили. Ты можешь просто болтать с пользователем (об артах, вкусах, чём угодно по теме): тогда отвечай в "say", а "actions" и "ask" оставляй пустыми. Если приложена картинка арта, смотри на неё как обычный человек: что происходит, кто и как изображён, одежда, обстановка, настроение, цвета; не пересказывай теги, а описывай увиденное. "ask" — вопросы пользователю «нравится ли тег?» (до 3 штук), только если уместно; иначе пустой список. "remember" — только если пользователь сказал что-то о своём вкусе надолго (не про этот арт); иначе пустой список. "rules" — если пользователь дал указание на будущее («если я спрашиваю…, то…», «всегда…», «запоминай…», «никогда…»): запиши правило своими словами одной фразой, ничего не теряя; такие правила сохраняются и показываются тебе в каждом запросе, выполняй их всегда сам, без напоминаний (с нужными actions, например lovePost и favoriteArtist). Иначе пустой список. "show" — если по ситуации уместно показать пользователю арт, гиф или видео (например, к шутке или в ответ на «покажи»): 1-3 объекта с booru-тегами (английские, через пробел, 1-3 тега; для гифов добавь animated или filetype:gif; для видео — video). В "say" коротко скажи, что показываешь. Если показывать нечего, оставь пустой список. Приложение само найдёт арты и покажет их в полном размере. "search" — если пользователь словами описал, какие арты хочет найти: переведи в 1-6 английских booru-тегов (без рейтинга и чёрного списка, их добавит приложение); иначе пустая строка. "next" — 2-3 очень коротких (до 4 слов) варианта следующего шага пользователя («найти ещё такие», «скрыть этот тег»); иначе пустой список.`;

/** Old chat turns are shortened to save tokens; the last two stay whole. */
const clipOld = t => (String(t).length > 600 ? String(t).slice(0, 600) + '…' : String(t));
import { isEco } from './aiEco.js';
const ECO_LINE = '\n\nРЕЖИМ ЭКОНОМИИ: отвечай очень кратко, 1-3 предложения, без длинных вступлений.';
const clip = (s, n) => String(s || '').slice(0, n);

/** Short description of the open post for the model. */
export function describePost(post) {
  if (!post) return 'Арт не открыт.';
  const line = (k, v) => (v ? `${k}: ${clip(v, 700)}\n` : '');
  return line('Автор', post.tag_string_artist) + line('Персонажи', post.tag_string_character)
    + line('Франшиза', post.tag_string_copyright) + line('Теги', post.tag_string_general || post.tag_string)
    + line('Рейтинг', post.rating);
}

/** Pulls the JSON object out of a model answer (it may come in a code block or with chatter). */
/**
 * A reply cut off by the length limit (or slightly broken) is still worth reading:
 * take the text of "say" and every action object that arrived whole.
 */
export function salvageReply(text) {
  const say = /"say"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(text);
  if (!say) return null;
  let sayText = say[1];
  try { sayText = JSON.parse(`"${say[1].replace(/\\$/, '')}"`); } catch { sayText = say[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'); }
  const actions = [];
  const part = text.slice(say.index + say[0].length);
  for (const m of part.matchAll(/\{[^{}]*"type"[^{}]*\}/g)) {
    try { actions.push(JSON.parse(m[0])); } catch { /* skip the broken one */ }
  }
  return { say: sayText, actions };
}

export function parseAiReply(text) {
  const raw = String(text || '');
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  let obj = null;
  if (start >= 0 && end > start) {
    try { obj = JSON.parse(raw.slice(start, end + 1)); } catch { obj = null; }
  }
  if ((!obj || typeof obj !== 'object') && start >= 0) obj = salvageReply(raw.slice(start));
  if (!obj || typeof obj !== 'object') return { say: raw.trim(), actions: [], ask: [], remember: [], rules: [], show: [], scene: '', options: [], search: '', next: [], addTags: [], authors: [], newCast: [], taste: [], me: [], meOpinion: '' };
  const rawActions = Array.isArray(obj.actions) ? obj.actions : [];
  const configActions = rawActions.filter(a => a && CONFIG_TYPES.includes(a.type)).map(normalizeConfigAction).filter(Boolean).slice(0, 8);
  const actions = rawActions
    .filter(a => a && AI_ACTION_TYPES.includes(a.type) && (['ratePost', 'lovePost', 'clearLoved', 'restoreLoved'].includes(a.type) || (typeof a.tag === 'string' && a.tag.trim())))
    .map(a => ({ type: a.type, tag: (['ratePost', 'lovePost', 'clearLoved', 'restoreLoved'].includes(a.type)) ? '' : a.tag.trim().toLowerCase().replace(/\s+/g, '_'), value: a.value === -1 ? -1 : 1 }))
    .slice(0, 30)
    .concat(configActions);
  const ask = (Array.isArray(obj.ask) ? obj.ask : [])
    .filter(q => q && typeof q.tag === 'string' && q.tag.trim())
    .map(q => ({ tag: q.tag.trim().toLowerCase().replace(/\s+/g, '_'), explain: clip(q.explain, 240) }))
    .slice(0, 3);
  const remember = (Array.isArray(obj.remember) ? obj.remember : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 160)).slice(0, 3);
  const rules = (Array.isArray(obj.rules) ? obj.rules : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 300)).slice(0, 3);
  // Models send the tags as a string, an array, or a bare string: accept all three
  const showTags = x => (typeof x === 'string' ? x : Array.isArray(x && x.tags) ? x.tags.join(' ') : (x && x.tags)) || '';
  const show = (Array.isArray(obj.show) ? obj.show : [])
    .map(x => ({ raw: x, tags: String(showTags(x)).trim() }))
    .filter(x => x.tags)
    .map(x => ({ tags: x.tags.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5).join(' '), n: Math.min(3, Math.max(1, Number((x.raw && x.raw.n) || 1))) }))
    .slice(0, 2);
  const scene = typeof obj.scene === 'string' ? clip(obj.scene.trim(), 1200) : '';
  const options = (Array.isArray(obj.options) ? obj.options : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 80)).slice(0, 3);
  const search = typeof obj.search === 'string' ? obj.search.trim().toLowerCase().split(/\s+/).filter(t => /^[^\s]{1,60}$/.test(t)).slice(0, 6).join(' ') : '';
  const next = (Array.isArray(obj.next) ? obj.next : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 40)).slice(0, 3);
  const addTags = (Array.isArray(obj.addTags) ? obj.addTags : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().toLowerCase().replace(/\s+/g, '_').slice(0, 50)).slice(0, 10);
  const authors = (Array.isArray(obj.authors) ? obj.authors : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().toLowerCase().replace(/\s+/g, '_').slice(0, 60)).slice(0, 3);
  const newCast = (Array.isArray(obj.newCast) ? obj.newCast : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 1200)).slice(0, 5);
  const me = (Array.isArray(obj.me) ? obj.me : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 160)).slice(0, 1);
  const meOpinion = typeof obj.meOpinion === 'string' ? clip(obj.meOpinion.trim(), 600) : '';
  const taste = (Array.isArray(obj.taste) ? obj.taste : []).filter(x => typeof x === 'string' && x.trim()).map(x => clip(x.trim(), 160)).slice(0, 3);
  return { say: clip(obj.say, 4000), actions, ask, remember, rules, show, scene, options, search, next, addTags, authors, newCast, taste, me, meOpinion };
}

const rulesFirst = rules => (rules.length ? `ГЛАВНОЕ: правила пользователя важнее всех остальных указаний ниже, нарушать их нельзя ни при каких условиях:\n- ${rules.join('\n- ')}\n\n` : '');

/** Quiet short-answer mode for normal (non-RP) chat: a switch in the AI settings. */
export function shortOn() { try { return localStorage.getItem(profileKey('booru-ai-short')) === '1'; } catch { return false; } }
const SHORT_LINE = '\n\nКОРОТКИЙ РЕЖИМ: отвечай 1-2 короткими фразами по-русски, без вступлений и списков, если пользователь прямо не попросил подробно.';

/** Sends the chat to the user's provider and returns the raw answer text. */
export async function askAi(cfg, messages, post, image = '', opts = {}) {
  const rpUi = loadUi();
  if (rpUi.rpOnly) return askRp(cfg, messages, image, rpUi);
  const notes = loadNotes();
  const rules = loadRules();
  const registry = opts.registry ? `\n\n${opts.registry}` : '';
  const system = `${SYSTEM}${meCharLine()}${meLearnLine()}${notes.length ? `\n\nЗаметки о вкусе пользователя (запомнены раньше):\n- ${notes.join('\n- ')}` : ''}${likesLine() ? `\n\n${likesLine()}${dislikeLine()}${tasteLine()}` : ''}${opts.talk ? '\n\nРЕЖИМ РАЗГОВОРА: пользователь просто хочет поговорить. Беседуй свободно и по-человечески на любую тему, но в рамках постоянных правил. НЕ предлагай и НЕ выполняй действий: поле "actions" оставь пустым.' : ''}${opts.suggestOnly ? '\n\nРЕЖИМ ПРЕДЛОЖЕНИЙ: действия из "actions" пользователь увидит списком и подтвердит сам, поэтому предложи 5-10 осмысленных действий по тегам и авторам.' : ''}${opts.talk ? '' : loadLoved().length ? `\n\nАрты, которые пользователь назвал любимыми (запомнены целиком; опирайся на них, когда советуешь и сравниваешь):\n${describeLoved()}` : ''}${Array.isArray(image) && image.length > 1 && post && /^(gif|mp4|webm|zip)$/i.test(String(post.file_ext || '')) ? '\n\nПриложены несколько кадров из одной анимации/видео по порядку времени: опиши, что происходит в движении.' : ''}${shortOn() ? SHORT_LINE : ''}${registry}\n\nТекущий арт:\n${describePost(post)}${rules.length ? `\n\n=== ПОСТОЯННЫЕ ПРАВИЛА ПОЛЬЗОВАТЕЛЯ ===\nЭто высший приоритет: они ОТМЕНЯЮТ любые указания выше про длину, стиль и подробность ответа. Выполняй каждое в каждом ответе, до последней буквы (лимиты длины соблюдай строго):\n- ${rules.join('\n- ')}\n=== КОНЕЦ ПРАВИЛ ===` : ''}`;
  const ui = loadUi();
  const history = messages.slice(-(isEco() ? 4 : (ui.memory || 12))).map((m, i, arr) => ({ role: m.role, content: i < arr.length - 2 ? clipOld(m.text) : m.text }));
  if (rules.length && history.length && history[history.length - 1].role === 'user') {
    const last = history[history.length - 1];
    history[history.length - 1] = { ...last, content: `${last.content}\n\n[Напоминание: правила пользователя главнее всего, выполни их строго: ${rules.join(' | ')}]` };
  }
  const role = buildRole(ui);
  const scene = loadScene();
  const roleBlock = role ? `ТЫ ИГРАЕШЬ РОЛЬ. Оставайся в образе, отвечай от лица персонажа, не выходи из роли без просьбы пользователя:\n${role}\n${scene ? `\nКОНСПЕКТ СЦЕНЫ (что было раньше, опирайся на него):\n${scene}\n` : ''}\nВ режиме роли в JSON ответа добавляй поля: "scene" — обновлённый краткий конспект сцены на 2-4 предложения (где вы, что произошло, что обещано; учитывай прежний конспект) и "options" — 3 коротких варианта, как пользователь может продолжить (до 8 слов каждый).\n\n` : '';
  return callAi(cfg, roleBlock + rulesFirst(rules) + system + (isEco() ? ECO_LINE : ''), history, image, isEco() ? 900 : 2600);
}

/** One request to the user's provider. `images` (data URLs) go with the last message. Returns the answer text. */
/** True when today's request count has reached the daily limit (limit 0 = unlimited). */
export function isOverLimit(all, limit, now = Date.now()) {
  const max = Number(limit) || 0;
  if (max <= 0) return false;
  const day = (all || {})[dayKey(now)];
  return !!day && day.req >= max;
}

/** Main model first; if it errors or answers with nothing, the backup model (cfg.backup) takes over. */
async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch {
    throw new Error(/^\s*</.test(text) ? 'Сервер вернул веб-страницу вместо ответа ИИ. Проверьте адрес подключения.' : 'Сервер ответил не в том формате (не JSON).');
  }
}

export async function callAi(cfg, system, history, image = '', maxTokens = 700) {
  if (cfg && isOverLimit(readUsage(), cfg.dailyLimit)) throw new Error(`Достигнут дневной лимит ИИ-запросов (${cfg.dailyLimit}). Изменить его можно в настройках ИИ.`);
  const chain = chainOf(cfg);
  if (!chain.length) return callAiOnce(cfg, system, history, image, maxTokens);
  // Sleeping connections are skipped, unless every one of them sleeps
  const awake = chain.map((e, i) => ({ e, n: i + 1 })).filter(x => !sleepInfo(x.e));
  let order = awake.length ? awake : chain.map((e, i) => ({ e, n: i + 1 }));
  // Rotation: each request starts with the next connection, the rest follow in order
  if (rotateOn() && order.length > 1) {
    const start = nextRotation(order.length);
    order = [...order.slice(start), ...order.slice(0, start)];
  }
  let firstError = null; const failures = [];
  for (let k = 0; k < order.length; k++) {
    const { e, n } = order[k];
    const last = k === order.length - 1;
    try {
      const text = await callAiOnce({ ...e, backup: null, extras: null }, system, history, image, maxTokens, last ? 90000 : 30000);
      if ((text || '').trim() || last) { setVia(e, n, chain.length); return text; }
    } catch (error) {
      firstError = firstError || error;
      failures.push(`№${n} ${vendorOf(e) || e.provider || 'подключение'}: ${error && error.message ? error.message : 'ошибка'}`);
      markFailed(e, error);
    }
  }
  if (failures.length > 1) throw new Error(`Ни одно подключение не ответило:\n${failures.join('\n')}`);
  throw firstError || new Error('ИИ не ответил');
}

/** Rotation of AI connections between requests (profile setting). */
export function rotateOn() { try { return localStorage.getItem(profileKey('booru-ai-rotate')) === '1'; } catch { return false; } }
function nextRotation(total) {
  try {
    const key = profileKey('booru-ai-rr');
    const c = (Number(localStorage.getItem(key)) || 0) % total;
    localStorage.setItem(key, String((c + 1) % total));
    return c;
  } catch { return 0; }
}
/** Internet search for arts: only OpenRouter supports it here, and it costs extra tokens, so it is off by default. */
export function webSearchOn() { try { return localStorage.getItem(profileKey('booru-ai-web')) === '1'; } catch { return false; } }
async function callAiOnce(cfg, system, history, image = '', maxTokens = 700, timeoutMs = 90000) {
  const images = (Array.isArray(image) ? image : [image]).filter(Boolean);
  const provider = AI_PROVIDERS[cfg.provider] || AI_PROVIDERS.openai;
  const url = normalizeUrl(cfg.url || provider.url || '', provider.kind);
  const model = (cfg.model || provider.model || '').trim();
  if (!cfg.key) throw new Error('Не указан API-ключ');
  if (!url || !model) throw new Error('Не указан адрес или модель');
  // Some models (DeepSeek and others) reject two same-role messages in a row or a chat that starts with the assistant
  const msgs = [];
  for (const m of history) {
    if (msgs.length && msgs[msgs.length - 1].role === m.role) msgs[msgs.length - 1].content += `\n\n${m.content}`;
    else if (msgs.length || m.role === 'user') msgs.push({ ...m });
  }
  if (!msgs.length && history.length) msgs.push({ role: 'user', content: history[history.length - 1].content });
  if (/reason|r1|think/i.test(model)) maxTokens = Math.max(maxTokens, 4000);
  if (images.length && msgs.length) {
    const last = msgs[msgs.length - 1];
    const parts = images.map(img => (provider.kind === 'anthropic'
      ? { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.split(',')[1] || '' } }
      : { type: 'image_url', image_url: { url: img } }));
    last.content = [...parts, { type: 'text', text: last.content }];
  }
  // DeepSeek models can search the web through their own tool. If the provider refuses the tool, the request is sent without it.
  const deepseekSearch = webSearchOn() && /deepseek/i.test(model) && provider.kind !== 'anthropic';
  const send = async (tokens, noTools = false) => {
    if (provider.kind === 'anthropic') {
      return httpFetch(url, {
        method: 'POST', timeoutMs,
        headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: tokens, system, messages: msgs }),
      });
    }
    return httpFetch(url, {
      method: 'POST', timeoutMs,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({ model, max_tokens: tokens, temperature: 0.4, ...(deepseekSearch && !noTools ? { tools: [{ type: 'deepseek_web_search' }, { type: 'deepseek_read_url' }] } : {}), ...(url.includes('deepseek') && !/reason|r1/i.test(model) ? { response_format: { type: 'json_object' } } : {}), ...(url.includes('openrouter.ai') ? { reasoning: { effort: 'low' } } : {}), ...(url.includes('openrouter.ai') && webSearchOn() ? { plugins: [{ id: 'web', max_results: 3 }] } : {}), messages: [{ role: 'system', content: system }, ...msgs] }),
    });
  };
  let response = await send(maxTokens);
  if (response.status === 400 && deepseekSearch) response = await send(maxTokens, true);
  if (response.status === 400 && images.length && msgs.length) {
    // The model cannot see pictures (e.g. DeepSeek): resend as text only
    const last = msgs[msgs.length - 1];
    if (Array.isArray(last.content)) { last.content = (last.content.find(c => c.type === 'text') || {}).text || ''; response = await send(maxTokens); }
  }
  if (response.status === 402) {
    // OpenRouter: "can only afford N" tokens on this key. Retry once with a smaller answer limit.
    let why = '';
    try { why = await response.text(); } catch { /* ignore */ }
    const afford = affordableTokens(why);
    if (afford && afford >= 120 && afford < maxTokens) response = await send(Math.max(100, afford - 20));
    if (response.status === 402) throw new Error(creditsMessage(why));
  }
  if (!response.ok) {
    let why = '';
    try { why = clip(await response.text(), 200); } catch { /* ignore */ }
    if (/^\s*</.test(why)) why = 'Сервер вернул веб-страницу. Проверьте адрес: он должен вести на …/v1/chat/completions.';
    const err = new Error(`ИИ ответил ошибкой ${response.status}. ${why}`); err.status = response.status; throw err;
  }
  const data = await readJson(response);
  try { addUsage(data && data.usage); } catch { /* statistics are optional */ }
  const extract = d => provider.kind === 'anthropic'
    ? (d.content || []).map(c => c.text || '').join('')
    : (d?.choices?.[0]?.message?.content || '');
  const first = extract(data);
  // Reasoning models can spend the whole budget thinking and return nothing: retry once with more room
  if (!first.trim() && maxTokens < 4000) {
    try {
      const again = await send(Math.min(4000, maxTokens * 4));
      if (again.ok) { const d2 = await readJson(again); try { addUsage(d2 && d2.usage); } catch { /* optional */ } return extract(d2); }
    } catch { /* fall through to the empty answer */ }
  }
  return first;
}

/** Applies parsed actions to the tag lists. Returns { prefs, blacklist, favoriteArtists, ratePost, summary }. */
export function applyAiActions(prefs, actions, blacklist = []) {
  let cur = { likedTags: prefs?.likedTags || [], dislikedTags: prefs?.dislikedTags || [], boostedTags: prefs?.boostedTags || [] };
  let favoriteArtists = Array.isArray(prefs?.favoriteArtists) ? [...prefs.favoriteArtists] : [];
  const black = [...blacklist];
  let ratePost = 0;
  let lovePost = false;
  let clearLoved = false, restoreLoved = false;
  const unblock = [];
  const summary = [];
  for (const a of actions) {
    if (CONFIG_TYPES.includes(a.type)) continue;
    if (a.type === 'lovePost') { lovePost = true; summary.push('арт запомнен'); continue; }
    if (a.type === 'clearLoved') { clearLoved = true; summary.push('запомненные арты удалены (копия сохранена)'); continue; }
    if (a.type === 'restoreLoved') { restoreLoved = true; summary.push('запомненные арты возвращены'); continue; }
    if (a.type === 'ratePost') { ratePost = a.value; summary.push(a.value > 0 ? 'арт: нравится' : 'арт: не нравится'); continue; }
    if (a.type === 'forget') {
      const without = arr => (arr || []).filter(t => t !== a.tag);
      cur = { likedTags: without(cur.likedTags), dislikedTags: without(cur.dislikedTags), boostedTags: without(cur.boostedTags) };
      favoriteArtists = favoriteArtists.filter(t => t !== a.tag);
      summary.push(`${a.tag}: убран из списков`); continue;
    }
    if (a.type === 'unblock') { unblock.push(a.tag); summary.push(`${a.tag}: убран из чёрного списка`); continue; }
    if (a.type === 'favoriteArtist') {
      if (!favoriteArtists.includes(a.tag)) favoriteArtists.push(a.tag);
      summary.push(`автор ${a.tag} в любимых`); continue;
    }
    cur = nextTagLists({ ...prefs, ...cur }, a.type, a.tag);
    if (a.type === 'block' && !black.includes(a.tag)) black.push(a.tag);
    summary.push(`${a.tag}: ${{ more: 'очень нравится', like: 'нравится', dislike: 'не нравится', block: 'блок' }[a.type]}`);
  }
  return { prefs: { ...cur, favoriteArtists }, blacklist: black.filter(t => !unblock.includes(t)), unblock, ratePost, lovePost, clearLoved, restoreLoved, summary };
}

/** Answers to "do you like tag X?" mapped to actions. "sometimes" changes nothing. */
export const ASK_ANSWERS = [
  { id: 'more', label: 'Очень' },
  { id: 'like', label: 'Да' },
  { id: 'sometimes', label: 'Иногда' },
  { id: 'dislike', label: 'Нет' },
  { id: 'block', label: 'Скрыть' },
];

/** Text for the model describing the user's marks (x, y in 0..1). */
export function describeMarks(marks) {
  if (!marks || !marks.length) return '';
  const pct = n => Math.round(n * 100);
  const where = m => {
    if (!m.pts) return `${pct(m.x)}% слева, ${pct(m.y)}% сверху`;
    const xs = m.pts.map(p => p[0]); const ys = m.pts.map(p => p[1]);
    return `нарисовано карандашом: область от ${pct(Math.min(...xs))}% до ${pct(Math.max(...xs))}% по ширине и от ${pct(Math.min(...ys))}% до ${pct(Math.max(...ys))}% по высоте`;
  };
  return 'Я отметил на картинке места: зелёный круг с + или зелёный рисунок — нравится, красный круг с − или красный рисунок — не нравится.\n'
    + marks.map((m, i) => `${i + 1}. ${m.v > 0 ? 'нравится' : 'не нравится'} (${where(m)})`).join('\n')
    + '\nПойми по картинке, какие теги арта относятся к этим местам, и предложи/примени действия.';
}

// Standing rules the user gave ("if I ask whether I like an art and you think so, remember it...")
/** The saved AI provider settings of the current profile (key, model, ...). */
// API keys are kept once for the whole app, so a new or smaller profile does not need them typed again.
const KEYS_GLOBAL = 'booru-ai-keys-global';
const keyId = e => `${String(e.provider || '')}|${String(e.url || '').trim().replace(/\/+$/, '')}`;
function readKeyMap() { try { return JSON.parse(localStorage.getItem(KEYS_GLOBAL) || '{}') || {}; } catch { return {}; } }
// Only the connections (provider, address, model, keys, backups, extra connections) are shared.
// Rules, notes, loved arts, daily limit and the rest stay per profile.
const CONN_GLOBAL = 'booru-ai-connections-global';
const CONN_FIELDS = ['provider', 'key', 'model', 'url', 'backup', 'extras'];
function pickConnections(cfg) { const out = {}; for (const f of CONN_FIELDS) if (cfg && cfg[f] !== undefined) out[f] = cfg[f]; return out; }
function readConnectionsRecord() { try { return JSON.parse(localStorage.getItem(CONN_GLOBAL) || 'null'); } catch { return null; } }
// The "original" is the profile with the most connections. Other profiles only replace it
// when they have more connections, or when they are the original themselves.
function connCount(c) { return c ? [c, c.backup, ...((c.extras) || [])].filter(e => e && e.key).length : 0; }
function currentProfileId() { try { return getActiveProfile().id || 'default'; } catch { return 'default'; } }
function rememberKeys(cfg) {
  try {
    if (cfg && cfg.key) {
      const picked = pickConnections(cfg);
      const stored = readConnectionsRecord();
      const me = currentProfileId();
      const count = connCount(picked);
      if (!stored || stored.from === me || count > (stored.count || 0)) {
        localStorage.setItem(CONN_GLOBAL, JSON.stringify({ from: me, count, conn: picked }));
      }
    }
  } catch { /* ignore */ }
  try {
    const map = readKeyMap();
    for (const e of [cfg, cfg && cfg.backup, ...((cfg && cfg.extras) || [])]) {
      if (e && e.key) map[keyId(e)] = e.key;
    }
    localStorage.setItem(KEYS_GLOBAL, JSON.stringify(map));
  } catch { /* ignore */ }
}
function fillKeys(e, map) { if (e && !e.key && map[keyId(e)]) e.key = map[keyId(e)]; return e; }
export function loadAiConfig() {
  try {
    const cfg = { provider: 'openai', key: '', model: '', url: '', ...JSON.parse(localStorage.getItem(profileKey('booru-ai-config')) || '{}') };
    // A profile without its own connections takes the shared ones
    if (!cfg.key) { const rec = readConnectionsRecord(); if (rec && rec.conn && rec.conn.key) Object.assign(cfg, rec.conn); }
    const map = readKeyMap();
    fillKeys(cfg, map);
    if (cfg.backup) fillKeys(cfg.backup, map);
    if (Array.isArray(cfg.extras)) cfg.extras.forEach(e => fillKeys(e, map));
    return cfg;
  } catch { return null; }
}

const RULES_KEY = () => profileKey('booru-ai-rules');
export const MAX_RULES = 20;
export function loadRules() {
  try { const l = JSON.parse(localStorage.getItem(RULES_KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string').slice(0, MAX_RULES) : []; } catch { return []; }
}
export function saveRules(list) { try { localStorage.setItem(RULES_KEY(), JSON.stringify(list.slice(0, MAX_RULES))); } catch { /* ignore */ } }
export function addRules(newRules) {
  const cur = loadRules(); const added = [];
  for (const n of newRules || []) { const t = String(n || '').trim(); if (t && !cur.some(c => c.toLowerCase() === t.toLowerCase())) { cur.push(t); added.push(t); } }
  saveRules(cur.slice(-MAX_RULES));
  return added;
}

// Notes about the user's taste that the AI sees in every request
const NOTES_KEY = () => profileKey('booru-ai-notes');
export const MAX_NOTES = 30;
export function loadNotes() {
  try {
    const list = JSON.parse(localStorage.getItem(NOTES_KEY()) || '[]');
    return Array.isArray(list) ? list.filter(x => typeof x === 'string').slice(0, MAX_NOTES) : [];
  } catch { return []; }
}
export function saveNotes(list) {
  try { localStorage.setItem(NOTES_KEY(), JSON.stringify(list.slice(0, MAX_NOTES))); } catch { /* ignore */ }
}
/** Adds new notes (no duplicates, newest kept when full). Returns the ones really added. */
export function addNotes(newNotes) {
  const cur = loadNotes();
  const added = [];
  for (const n of newNotes || []) {
    const t = String(n || '').trim();
    if (t && !cur.some(c => c.toLowerCase() === t.toLowerCase())) { cur.push(t); added.push(t); }
  }
  saveNotes(cur.slice(-MAX_NOTES));
  return added;
}

/** A compact description of the user's taste for the "analyze my taste" request. */
export function tasteSummary(prefs, topTags = []) {
  const list = (name, v) => (Array.isArray(v) && v.length ? `${name}: ${v.slice(0, 40).join(', ')}\n` : '');
  const text = list('Нравится', prefs && prefs.likedTags) + list('Очень нравится', prefs && prefs.boostedTags)
    + list('Не нравится', prefs && prefs.dislikedTags) + list('Любимые авторы', prefs && prefs.favoriteArtists)
    + list('Чаще всего лайкаю теги', topTags);
  return text || 'Пока нет сохранённых предпочтений.';
}

// Usage statistics: requests and tokens per day (kept ~2 months, on this device)
const USAGE_KEY = () => profileKey('booru-ai-usage');
const dayKey = d => new Date(d).toISOString().slice(0, 10);

export function readUsage() {
  try { const v = JSON.parse(localStorage.getItem(USAGE_KEY()) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

/** Records one request. `usage` is the provider's usage object (OpenAI or Anthropic style). */
export function addUsage(usage, now = Date.now()) {
  const all = readUsage();
  const k = dayKey(now);
  const day = all[k] || { req: 0, inp: 0, out: 0 };
  day.req += 1;
  day.inp += Number(usage && (usage.prompt_tokens ?? usage.input_tokens)) || 0;
  day.out += Number(usage && (usage.completion_tokens ?? usage.output_tokens)) || 0;
  all[k] = day;
  for (const key of Object.keys(all)) if (now - Date.parse(key) > 62 * 86400000) delete all[key];
  try { localStorage.setItem(USAGE_KEY(), JSON.stringify(all)); } catch { /* ignore */ }
  return day;
}

/** { today, month } totals for the current day and calendar month. */
export function usageTotals(all, now = Date.now()) {
  const k = dayKey(now);
  const month = k.slice(0, 7);
  const sum = { req: 0, inp: 0, out: 0 };
  for (const [key, v] of Object.entries(all || {})) {
    if (key.startsWith(month)) { sum.req += v.req || 0; sum.inp += v.inp || 0; sum.out += v.out || 0; }
  }
  return { today: (all && all[k]) || { req: 0, inp: 0, out: 0 }, month: sum };
}

// Chat history: kept on this device, last 60 messages
const CHAT_KEY = () => profileKey('booru-ai-chat');
export const MAX_CHAT = 60;
export function loadChat() {
  try {
    const list = JSON.parse(localStorage.getItem(CHAT_KEY()) || '[]');
    return Array.isArray(list) ? list.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string').slice(-MAX_CHAT) : [];
  } catch { return []; }
}
export function saveChat(messages) {
  const slim = messages.slice(-MAX_CHAT).map(m => ({ role: m.role, text: String(m.text).slice(0, 4000), shown: m.shown || '', art: /^https?:/.test(m.art || '') ? m.art : '',
    // Pictures the AI sent stay visible after reopening the chat (only web links, at most 4)
    options: (Array.isArray(m.options) ? m.options : []).slice(0, 6).map(o => String(o).slice(0, 80)),
    media: (Array.isArray(m.media) ? m.media : []).filter(a => a && /^https?:/.test(a.file_url || a.large_file_url || '')).slice(0, 4).map(a => ({ file_url: a.file_url || a.large_file_url, fallback_url: a.fallback_url || '', tag_string: a.tag_string || '' })) }));
  try { localStorage.setItem(CHAT_KEY(), JSON.stringify(slim)); } catch { /* ignore */ }
}
export function clearChat() { try { localStorage.removeItem(CHAT_KEY()); } catch { /* ignore */ } }

/** "...can only afford 312" -> 312 (OpenRouter's 402 text), else 0. */
export function affordableTokens(text) {
  const m = String(text || '').match(/can only afford (\d+)/i);
  return m ? Number(m[1]) : 0;
}

export function creditsMessage(text) {
  const afford = affordableTokens(text);
  return `Не хватает кредитов${afford ? ` (на ключе осталось примерно на ${afford} токенов)` : ''}. Пополните баланс OpenRouter или поднимите лимит ключа (openrouter.ai → Keys → Credit limit). Картинки стоят дороже текста.`;
}


// ---- Own quick replies in the chat ----
const QUICK_KEY = () => profileKey('booru-ai-quick');
export function loadQuick() {
  try { const l = JSON.parse(localStorage.getItem(QUICK_KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string').slice(0, 20) : []; } catch { return []; }
}
export function saveQuick(list) { try { localStorage.setItem(QUICK_KEY(), JSON.stringify(list.slice(0, 20))); } catch { /* ignore */ } }

/** Finds arts the AI asked to show: full-size file, in the user's ratings, without blacklisted tags. */

// Likes (mild) and favorites (strong) from the feed: tags of recent arts, for the RP prompt
async function likedRpLine() {
  let likes = [];
  let favs = [];
  try { likes = await StorageService.getInteractions('like'); } catch { /* none yet */ }
  try { favs = await StorageService.getInteractions('favorite'); } catch { /* none yet */ }
  const take = arr => [...(arr || [])].filter(i => i && i.metadata && i.metadata.post)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 8).map(i => i.metadata.post);
  const fmt = p => `- ${[p.tag_string_artist && `автор ${p.tag_string_artist}`, p.tag_string_character, (p.tag_string_general || p.tag_string || '').split(' ').slice(0, 20).join(' ')].filter(Boolean).join('; ')}`;
  const fav = take(favs);
  const lk = take(likes);
  if (!fav.length && !lk.length) return '';
  return `\n\nАрты в ИЗБРАННОМ у пользователя (сильная симпатия):\n${fav.map(fmt).join('\n') || '- нет'}\nАрты с ЛАЙКОМ из ленты (лёгкая симпатия):\n${lk.map(fmt).join('\n') || '- нет'}\nИзбранное весит заметно больше лайка. Это твои предположения о вкусе: не говори о них прямо, отражай в сцене и персонажах.`;
}

// Arts the user kept: the AI works out what in them may appear to please him and reflects it in the RP
function lovedRpLine() {
  const list = loadLoved();
  if (!list.length) return '';
  return `Запомненные арты пользователя (он отметил их как важные): ${describeLoved(list, 12)}. Проанализируй их: что в них могло понравиться пользователю (персонажи, поза, одежда, настроение, сеттинг, стиль) и отражай это в описаниях сцены, персонажах и вариантах ответа. Это твои предположения: не говори пользователю «вам нравится X» без прямого повода, просто учитывай.\n`;
}

export async function fetchShowArts(items, { ratings = [], blacklist = [] } = {}) {
  const { default: BooruService } = await import('./BooruService.js');
  const codes = { general: 'g', sensitive: 's', questionable: 'q', explicit: 'e' };
  const rc = ratings.map(r => codes[r] || r).filter(Boolean);
  const out = [];
  const black = new Set(blacklist);
  for (const item of items || []) {
    try {
      // 4-5 tags: the server gets the first three, the rest are checked here page by page; more than 5 are ignored
      const parts0 = item.tags.split(' ').filter(Boolean);
      if (parts0.length >= 4) {
        const server = parts0.slice(0, 3), local = parts0.slice(3);
        const found = [];
        for (let page = 1; page <= 5 && found.length < (item.n || 1); page++) {
          const rs = await BooruService.getPosts({ tags: `${server.join(' ')}${rc.length && rc.length < 4 ? ` rating:${rc.join(',')}` : ''}`, page, limit: 30, skipSort: true });
          if (!(rs || []).length) break;
          found.push(...rs.filter(p => (p.file_url || p.large_file_url) && matchesLocalTags(p, local) && !String(p.tag_string || '').split(' ').some(t => black.has(t))));
        }
        found.sort(() => Math.random() - 0.5);
        for (const p of found.slice(0, item.n || 1)) out.push(p);
        continue;
      }
      const tags = `${item.tags}${rc.length && rc.length < 4 ? ` rating:${rc.join(',')}` : ''}`;
      let rows = await BooruService.getPosts({ tags, page: 1 + Math.floor(Math.random() * 3), limit: 30, skipSort: true });
      // Nothing with all the tags: try the first tag alone
      // Still nothing: drop the rarest (last) tags one by one, down to the first one
      const parts = item.tags.split(' ').filter(Boolean);
      for (let k = parts.length - 1; k >= 1 && !(rows || []).length; k--) rows = await BooruService.getPosts({ tags: `${parts.slice(0, k).join(' ')}${rc.length && rc.length < 4 ? ` rating:${rc.join(',')}` : ''}`, page: 1, limit: 30, skipSort: true }).catch(() => []);
      const ok = (rows || []).filter(p => (p.file_url || p.large_file_url) && !String(p.tag_string || '').split(' ').some(t => black.has(t)));
      ok.sort(() => Math.random() - 0.5);
      for (const p of ok.slice(0, item.n || 1)) out.push(p);
    } catch { /* nothing for this one */ }
  }
  return out.slice(0, 4);
}

const RP_SYSTEM = `Ты ведёшь ролевую игру (отыгрыш) с пользователем. Играй свою роль живо, от первого лица, оставайся в образе. Ответ — ТОЛЬКО JSON: {"say":"реплика","scene":"обновлённый конспект сцены, 2-4 предложения","options":["вариант продолжения 1","вариант 2","вариант 3"],"show":[{"tags":"booru-теги английские","n":1}],"search":"booru-теги английские для поиска арта под новую сцену"}. "search" — теги для арта под текущий момент, даже если show пустой. "options" — три коротких варианта (до 8 слов), как пользователь может продолжить. "show" — когда в момент сцены уместно показать картинку: новое место, персонаж, важное действие или эмоция. Тогда добавь 1-3 тега booru (английские), по которым найдётся подходящий арт; если пользователь просит показать, обязательно добавь. Иначе пустой список. Никаких настроек приложения, тегов и действий.

Если пользователь просит создать стартовый сценарий, добавь поле "scenario": {"title":"до 4 слов","desc":"описание в одно предложение","prompt":"стартовая сцена в 3-5 предложениях"}. Иначе это поле не добавляй. Если персонаж уходит или сцена прерывается, добавь поле "note": записка от персонажа в 1-3 предложениях, её пользователь увидит при следующем открытии чата. Иначе это поле не добавляй.`;

/** RP-only mode: no app management, only the role, the scene notes and the user's rules. */
async function askRp(cfg, messages, image, ui) {
  const rules = loadRules();
  const role = buildRole(ui);
  const scene = loadScene();
  const liked = await likedRpLine();
  const extra = `\n\n${lovedRpLine()}${liked}${influenceLine()}${meCharLine()}${likesLine()}${dislikeLine()}${tasteLine()}\n${userNotesLine()}\n${bookLine()}\n${magicLine()}\n${worldLine()}\n${inventoryLine()}\n${relLine(loadRel())}\n${rpLenLine(loadRpLen())}\n${D20_LINE}\n${CONSEQUENCE_LINE}\n${RP_OPTIONS_LINE}\n${CAST_LINE}\n${CHARACTER_LINE}\n${SCENE_LINE}\n${stateLine(loadRpState())}\n${rpPrefsLines(loadRpPrefs())}\n${choicesLine()}\nВ теге арта перечисляй всех участников сцены (например 1girl 1boy), а не только одного персонажа. Теги оставляй короткими и общими.\nВ поле "options" всегда ровно 3 или 4 коротких варианта ответа пользователя, по-русски, от первого лица.\nЕсли в сцене появилось новое имя или место, добавь поле "dict": ["Имя — кто или что"]; иначе это поле не добавляй.`;
  const system = `${rulesFirst(rules)}${RP_SYSTEM}${extra}${webSearchOn() ? '\n\nЕсли можешь, поищи в интернете картинку под сцену, сравни найденные теги с тегами booru и верни в "search" лучшие booru-теги.' : ''}${role ? `\n\nТВОЯ РОЛЬ:\n${role}` : ''}${scene ? `\n\nКОНСПЕКТ СЦЕНЫ (опирайся на него):\n${scene}` : ''}`;
  const history = messages.slice(-(isEco() ? 4 : (ui.memory || 12))).map(m => ({ role: m.role, content: m.text }));
  return callAi(cfg, system + (isEco() ? ECO_LINE : ''), history, image, isEco() ? 700 : 1800);
}

export function saveAiConfig(cfg) {
  rememberKeys(cfg);
  try { localStorage.setItem(profileKey('booru-ai-config'), JSON.stringify(cfg)); } catch { /* ignore */ }
}
