// One switch for motion: full / simple (no extra flourishes) / off.
const KEY = 'booru-anim-mode';
export const ANIM_MODES = [['full', 'Полные'], ['simple', 'Простые'], ['off', 'Выключены']];
export function getAnim() { try { const v = localStorage.getItem(KEY); return v === 'simple' || v === 'off' ? v : 'full'; } catch { return 'full'; } }
export function applyAnim(mode = getAnim()) { if (typeof document !== 'undefined') document.documentElement.setAttribute('data-anim', mode); }
export function setAnim(mode) { try { localStorage.setItem(KEY, mode); } catch { /* ignore */ } applyAnim(mode); }
/** The system "remove animations" setting counts as off. */
export const animFull = () => getAnim() === 'full' && !(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
