// "Пауза ленты": the feed keeps what it has but does not fetch new arts (saves traffic).
const KEY = 'booru-feed-paused';
export function isFeedPaused() { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } }
export function setFeedPaused(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ } }
