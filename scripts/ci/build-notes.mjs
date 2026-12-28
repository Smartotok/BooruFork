// Prints the «Что нового» entry of one build as Markdown (for the GitHub run summary).
// Usage: node scripts/ci/build-notes.mjs <build-number>
import { readFileSync } from 'node:fs';

const build = String(process.argv[2] || '').trim();
const src = readFileSync(new URL('../../src/services/whatsNew.js', import.meta.url), 'utf8');
const head = new RegExp(`title: 'Build ${build} · ([^']*)',\\s*items: \\[([\\s\\S]*?)\\n\\s*\\],`);
const m = head.exec(src);
if (!m) {
  console.log(`## Build ${build}\n\nНет записи «Что нового» для этой сборки.`);
  process.exit(0);
}
const items = [...m[2].matchAll(/^\s*'((?:[^'\\]|\\.)*)',?\s*$/gm)].map(x => x[1].replace(/\\'/g, "'"));
console.log(`## Build ${build} · ${m[1]}\n`);
for (const t of items) console.log(`- ${t}`);
