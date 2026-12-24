// Interface version: "v2" is the new look, "v1" the old flat one (a switch in Settings → UI).
const KEY = 'booru-ui-version';
const PROFILE_PATHS = ['/profile', '/history', '/likes', '/favorites', '/reported', '/collection', '/browse'];

export function getUiVersion() {
  try { return localStorage.getItem(KEY) === 'v1' ? 'v1' : 'v2'; } catch { return 'v2'; }
}
export function applyUiVersion(v = getUiVersion()) {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('ui-v1', v === 'v1');
}
export function setUiVersion(v) {
  try { localStorage.setItem(KEY, v === 'v1' ? 'v1' : 'v2'); } catch { /* ignore */ }
  applyUiVersion();
}
export const areaOf = path => (PROFILE_PATHS.some(p => path === p || path.startsWith(p + '/')) ? 'profile' : 'feed');
export function applyArea(path) {
  if (typeof document !== 'undefined') document.documentElement.dataset.area = areaOf(path || '/');
}
