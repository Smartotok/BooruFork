// How many times each pool was opened (used to sort pools by "I open it most").
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-pool-views');
export function loadPoolViews() { try { return JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; } catch { return {}; } }
export function bumpPoolView(id) { const m = loadPoolViews(); m[id] = (m[id] || 0) + 1; try { localStorage.setItem(KEY(), JSON.stringify(m)); } catch { /* ignore */ } return m; }
