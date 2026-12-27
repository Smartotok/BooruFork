// Gentle "time for a break" reminder: counts only the time the app is on screen.
const KEY = 'booru-break-minutes';
export function getBreakMinutes() { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } }
export function setBreakMinutes(m) { try { localStorage.setItem(KEY, String(Math.max(0, Number(m) || 0))); } catch { /* ignore */ } }

let spent = 0; let timer = null; let extra = 0;
/** Calls onDue() each time another limit's worth of screen time has passed. Returns a stop function. */
export function startBreakWatch(onDue) {
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    const limit = getBreakMinutes();
    if (!limit || (typeof document !== 'undefined' && document.hidden)) return;
    spent += 15;
    if (spent >= (limit * 60) + extra) { spent = 0; extra = 0; onDue(); }
  }, 15000);
  return () => { clearInterval(timer); timer = null; };
}
/** "Another N minutes" button. */
export function snoozeBreak(min = 10) { extra = Math.max(0, min * 60 - 0); spent = 0; }
