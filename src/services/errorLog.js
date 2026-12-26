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
  return [list.map(i => `[${localStamp(i.at)}] ${i.text}`).join('\n\n') || 'Ошибок нет.', formatPerf()].filter(Boolean).join('\n\n');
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

// How long the feed took to prepare, to spot slow profiles (last 30, only batches over 1.5 s are kept loud)
const PERF_KEY = 'booru-perf-log';
export function recordPerf(what, ms, note = '') {
  try {
    const list = JSON.parse(localStorage.getItem(PERF_KEY) || '[]');
    list.push({ at: new Date().toISOString(), what, ms, note });
    localStorage.setItem(PERF_KEY, JSON.stringify(list.slice(-30)));
  } catch { /* ignore */ }
}
export function formatPerf() {
  try {
    const list = JSON.parse(localStorage.getItem(PERF_KEY) || '[]');
    if (!list.length) return '';
    const avg = Math.round(list.reduce((a, b) => a + b.ms, 0) / list.length);
    return `Скорость ленты: в среднем ${avg} мс, последние:\n` + list.slice(-8).map(i => `${localStamp(i.at, true)} ${i.what} ${i.ms} мс ${i.note}`).join('\n');
  } catch { return ''; }
}

/** The log keeps UTC; people read it in their own time zone. */
export function localStamp(iso, timeOnly = false) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return timeOnly ? d.toLocaleTimeString('ru-RU') : d.toLocaleString('ru-RU');
}
