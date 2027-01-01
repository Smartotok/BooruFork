// Daily automatic copy of all profiles into Download/BooruRamen (Android only),
// a safety net for reinstalls. One file per day; the switch lives in Profiles.
import { dumpAllProfiles } from './ProfileService.js';
import { hasNativeFiles, saveTextFileNative } from './nativeFiles.js';

const KEY = 'booru-autobackup';
export const BACKUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

export function readBackupState() {
  try { return { enabled: true, last: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { enabled: true, last: 0 }; }
}
export function writeBackupState(patch) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readBackupState(), ...patch })); } catch { /* ignore */ }
}

export const isBackupDue = (state, now = Date.now()) => !!state.enabled && now - (state.last || 0) >= BACKUP_INTERVAL_MS;
export const backupFileName = (now = Date.now()) => `Boorufork-backup-${new Date(now).toISOString().slice(0, 10)}.json`;

/** Makes the copy when it is due (or `force`). Returns { ok, where } or null when skipped. */
export async function runAutoBackup({ force = false, now = Date.now() } = {}) {
  if (!hasNativeFiles()) return null;
  const state = readBackupState();
  if (!force && !isBackupDue(state, now)) return null;
  const payload = await dumpAllProfiles({ light: true });
  const text = JSON.stringify(payload);
  // Never overwrite a good backup with an empty or near-empty dump
  if (!payload.profiles || !payload.profiles.length || text.length < 200) return { ok: false, where: 'empty-dump-skipped' };
  const result = saveTextFileNative(backupFileName(now), text);
  if (result.ok) {
    writeBackupState({ last: now });
    saveTextFileNative('Boorufork-latest.json', text); // fixed name: easy to find
  }
  return result;
}
