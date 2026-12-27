// Taste diary: weekly AI reports kept so changes in taste can be re-read later.
import { profileKey } from './profileKey.js';
const KEY = () => profileKey('booru-ai-diary');
export function loadDiary() { try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
function save(l) { try { localStorage.setItem(KEY(), JSON.stringify(l.slice(-20))); } catch { /* ignore */ } }
export function addDiary(text) { const t = String(text || '').trim().slice(0, 3000); if (t) save([...loadDiary(), { at: Date.now(), text: t }]); }
export function removeDiary(at) { save(loadDiary().filter(x => x.at !== at)); }
