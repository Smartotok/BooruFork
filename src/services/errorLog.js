// A short log of app errors kept on the phone, so a crash can be reported by copying it.
const KEY = 'booru-error-log';
const MAX = 40;

const text = e => {
  try {
    const r = e && e.reason !== undefined ? e.reason : e;
    return String((r && (r.stack || r.message)) || (e && e.message) || r).slice(0, 400);
  } catch { return 'unknown error'; }
};

export function readErrors() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function recordError(e) {
  try {
    const list = readErrors();
    list.push({ at: new Date().toISOString(), text: text(e) });
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch { /* ignore */ }
}
export function clearErrors() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
export function formatErrors(list = readErrors()) {
  return list.map(i => `[${i.at}] ${i.text}`).join('\n\n') || 'Ошибок нет.';
}
export function startErrorLog() {
  window.addEventListener('error', recordError);
  window.addEventListener('unhandledrejection', recordError);
}

/** "3 дня назад" style age of the last backup, and whether it is stale. */
export function backupAge(last, now = Date.now()) {
  if (!last) return { text: 'копии ещё не было', stale: true };
  const hours = Math.floor((now - last) / 3600000);
  if (hours < 1) return { text: 'меньше часа назад', stale: false };
  if (hours < 48) return { text: `${hours} ч назад`, stale: false };
  return { text: `${Math.floor(hours / 24)} дн. назад`, stale: true };
}
