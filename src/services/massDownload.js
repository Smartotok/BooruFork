// Mass download, as on Danbooru: a whole result list (or the picked arts) is
// saved one after another with a running count, and a failure of one file
// never stops the rest.
import { downloadPost } from './downloadPost.js';

/** Runs `worker` over items with limited parallelism. Returns { done, failed, errors }. */
export async function runQueue(items, worker, { parallel = 2, onProgress = () => {}, shouldStop = () => false } = {}) {
  const list = [...items];
  const result = { done: 0, failed: 0, errors: [] };
  let next = 0;
  const lane = async () => {
    while (next < list.length && !shouldStop()) {
      const item = list[next++];
      try {
        const r = await worker(item);
        if (r && r.ok === false) { result.failed++; result.errors.push(r.error || 'ошибка'); } else result.done++;
      } catch (e) { result.failed++; result.errors.push(e && e.message ? e.message : 'ошибка'); }
      onProgress({ ...result, total: list.length });
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, list.length) || 1 }, lane));
  return result;
}

/** Saves the posts to the gallery. Returns the final tally. */
export function downloadMany(posts, opts = {}) {
  const withFile = (posts || []).filter(p => p && p.file_url);
  return runQueue(withFile, post => downloadPost(post, { prefix: opts.prefix || '' }), opts);
}

export const summaryText = r => `Сохранено: ${r.done}${r.failed ? `, не удалось: ${r.failed}` : ''}`;
