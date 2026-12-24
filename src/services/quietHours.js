// Quiet hours: at night the app dims, loses its animations and stops
// auto-scrolling, so the feed does not hit the eyes.
const toMinutes = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** Pure: is `date` inside the window from..to (the window may cross midnight)? */
export function isQuietNow({ enabled, from, to } = {}, date = new Date()) {
  if (!enabled) return false;
  const a = toMinutes(from), b = toMinutes(to);
  if (a === null || b === null || a === b) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  return a < b ? now >= a && now < b : now >= a || now < b;
}

export const QUIET_CLASS = 'quiet-night';
export const isQuietActive = () => typeof document !== 'undefined' && document.documentElement.classList.contains(QUIET_CLASS);

let timer = null;
/** Keeps the page class in step with the settings (read through `getCfg`). */
export function startQuietHours(getCfg) {
  if (typeof document === 'undefined') return;
  const tick = () => {
    let on = false;
    try { on = isQuietNow(getCfg()); } catch { /* keep off */ }
    document.documentElement.classList.toggle(QUIET_CLASS, on);
  };
  tick();
  if (timer) clearInterval(timer);
  timer = setInterval(tick, 30000);
  return tick;
}
