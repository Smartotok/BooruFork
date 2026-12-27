// Matches files picked from the Downloads folder to arts: by "<site>_<id>" in the name,
// by an md5 name, and (as a last try) by tag-like words in the name.
const SITE_WORDS = ['danbooru', 'gelbooru', 'yandere', 'konachan', 'safebooru', 'rule34', 'pixiv', 'pximg', 'sankaku', 'e621', 'moebooru', 'lolibooru'];

const adapterText = a => `${a.name || ''} ${a.type || ''} ${a.url || a.baseUrl || ''}`.toLowerCase();
const pickAdapter = (adapters, word) => adapters.find(a => adapterText(a).includes(word === 'pximg' ? 'pixiv' : word));

export function parseName(name) {
  const base = String(name || '').replace(/\.[a-z0-9]{2,5}$/i, '');
  const md5 = base.match(/(?:^|[^a-f0-9])([a-f0-9]{32})(?:[^a-f0-9]|$)/i);
  const low = base.toLowerCase();
  const site = SITE_WORDS.find(w => low.includes(w)) || '';
  const idm = base.match(/(?:^|[^0-9])(\d{3,10})(?:[^0-9]|$)/);
  const words = low.replace(/[^a-z0-9_\s-]/g, ' ').split(/[\s-]+/).filter(w => /^[a-z][a-z0-9_]{2,}$/.test(w) && !SITE_WORDS.includes(w) && !/^(liked|favorited|image|img|photo|download|sample)$/.test(w)).slice(0, 3);
  return { site, id: idm ? idm[1] : '', md5: md5 ? md5[1].toLowerCase() : '', words };
}

async function one(adapters, name) {
  const info = parseName(name);
  const tryTags = async (ad, tags) => { try { const r = await ad.getPosts({ tags, page: 1, limit: 1, skipSort: true }); return r && r[0] ? r[0] : null; } catch { return null; } };
  const ordered = info.site ? [pickAdapter(adapters, info.site), ...adapters].filter(Boolean) : adapters;
  if (info.id && info.site) { const p = await tryTags(ordered[0], `id:${info.id}`); if (p) return { post: p, how: 'id' }; }
  if (info.md5) { for (const ad of ordered.slice(0, 3)) { const p = await tryTags(ad, `md5:${info.md5}`); if (p) return { post: p, how: 'md5' }; } }
  if (info.id && !info.site) { const p = await tryTags(adapters[0], `id:${info.id}`); if (p) return { post: p, how: 'id' }; }
  if (info.words.length >= 2) { const p = await tryTags(ordered[0] || adapters[0], info.words.join(' ')); if (p) return { post: p, how: 'tags' }; }
  return null;
}

/** files: array of File/{name}. Returns { found: [{post, how}], missed: [name] }. */
export async function matchFiles(files, adapters, onProgress = () => {}) {
  const found = []; const missed = []; const seen = new Set();
  let done = 0;
  const queue = [...files];
  const worker = async () => {
    while (queue.length) {
      const f = queue.shift();
      const r = await one(adapters, f.name).catch(() => null);
      if (r && r.post && !seen.has(`${r.post.source || ''}|${r.post.id}`)) { seen.add(`${r.post.source || ''}|${r.post.id}`); found.push(r); }
      else if (!r) missed.push(f.name);
      onProgress(++done, files.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { found, missed };
}
