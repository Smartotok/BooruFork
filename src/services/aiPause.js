// Pause the AI feed for this session only: the setting itself is not changed.
const KEY = 'booru-ai-paused';

export function isAiPaused() {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

const STATS_KEY = 'booru-ai-batch-stats';

/** How many arts this session came from the AI queries, out of all arts fetched. */
export function readBatchStats() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STATS_KEY) || '{}');
    return { ai: Number(v.ai) || 0, total: Number(v.total) || 0 };
  } catch { return { ai: 0, total: 0 }; }
}

export function addBatchStats(ai, total) {
  try {
    const s = readBatchStats();
    sessionStorage.setItem(STATS_KEY, JSON.stringify({ ai: s.ai + ai, total: s.total + total }));
  } catch { /* private mode */ }
}

export function setAiPaused(on) {
  try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* private mode */ }
}
