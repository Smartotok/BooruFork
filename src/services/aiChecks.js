// Extra AI checks: rules conflicts, a self-check of a reply against the rules, and a side-by-side answer from two models.
import { callAi } from './aiAssistant.js';

const MAX = 1200;

/** Looks for conflicts, duplicates and long wording among the user's permanent rules. */
export async function checkRules(cfg, rules) {
  if (!cfg || !cfg.key) return { ok: false, error: 'Сначала добавьте подключение ИИ.' };
  if (!rules.length) return { ok: false, error: 'Правил пока нет.' };
  const system = 'Ты проверяешь список постоянных правил пользователя для ИИ-помощника. Найди противоречия, дубли и слишком длинные формулировки, которые можно сократить. Ответь по-русски, коротко, маркированным списком. Если всё в порядке, так и напиши. Ничего не выдумывай.';
  const data = rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
  try {
    const text = String(await callAi(cfg, system, [{ role: 'user', content: data }], '', 500) || '').trim();
    return text ? { ok: true, text: text.slice(0, MAX) } : { ok: false, error: 'ИИ ответил пустым текстом.' };
  } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
}

/** Checks one assistant reply against the user's rules. */
export async function checkReply(cfg, rules, reply) {
  if (!cfg || !cfg.key) return { ok: false, error: 'Сначала добавьте подключение ИИ.' };
  if (!rules.length) return { ok: false, error: 'Правил пока нет, сверять не с чем.' };
  const system = 'Ты проверяешь ответ ассистента на соответствие правилам пользователя. Если нарушений нет, ответь одной фразой «Нарушений не найдено». Если есть, назови 1-3 нарушения по-русски, коротко, и какое правило нарушено.';
  const data = `Правила:\n${rules.map(r => '- ' + r).join('\n')}\n\nОтвет ассистента:\n${String(reply || '').slice(0, 3000)}`;
  try {
    const text = String(await callAi(cfg, system, [{ role: 'user', content: data }], '', 400) || '').trim();
    return text ? { ok: true, text: text.slice(0, MAX) } : { ok: false, error: 'ИИ ответил пустым текстом.' };
  } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
}

/** Asks the main model and the backup model the same question; each answer is returned on its own. */
export async function compareAnswers(cfgMain, cfgBackup, history) {
  const system = 'Ответь на последнее сообщение пользователя кратко и по существу, по-русски.';
  const hist = history.map(m => ({ role: m.role, content: String(m.text || '').slice(0, 1500) }));
  const one = async (cfg) => {
    if (!cfg || !cfg.key) return 'Не настроено.';
    try { return String(await callAi({ ...cfg, backup: null }, system, hist, '', 600) || '').trim() || 'Пустой ответ.'; }
    catch (e) { return 'Ошибка: ' + (e && e.message ? e.message : String(e)); }
  };
  const [a, b] = await Promise.all([one(cfgMain), one(cfgBackup)]);
  return { a, b };
}
