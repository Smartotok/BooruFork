// "Экономный режим": one switch for speed, battery and traffic.
// It turns on existing options; turning it off restores the previous animation mode.
import { useSettingsStore } from '../stores/settings';
import { getAnim, setAnim } from './animMode.js';

const KEY = 'booru-eco';
const PREV = 'booru-eco-prev-anim';
export function ecoOn() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }

export function setEco(on) {
  try {
    if (on) {
      localStorage.setItem(PREV, getAnim());
      setAnim('off');
    } else {
      setAnim(localStorage.getItem(PREV) || 'full');
    }
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch { /* storage may be blocked */ }
  try {
    const st = useSettingsStore();
    // Traffic: keep the smaller images; battery and memory: no offline caching in the background
    st.$patch(on ? { saveTraffic: true, offlineCache: false } : {});
    st.saveSettings();
  } catch { /* settings not ready yet */ }
}
