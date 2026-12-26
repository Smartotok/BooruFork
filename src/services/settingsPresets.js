// Named sets of settings ("дома", "на людях"...): one tap swaps the whole configuration.
import { buildSettingsBackup, restoreSettingsBackup } from './settingsBackup.js';

const KEY = 'booru-settings-presets';
export function loadPresets() {
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
function savePresets(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* ignore */ } }

export async function savePreset(name) {
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean) return false;
  const all = loadPresets();
  all[clean] = await buildSettingsBackup();
  savePresets(all);
  return true;
}
export async function applyPreset(name) {
  const snap = loadPresets()[name];
  if (!snap) throw new Error('Набор не найден');
  return restoreSettingsBackup(JSON.stringify(snap));
}
export function deletePreset(name) { const all = loadPresets(); delete all[name]; savePresets(all); }
