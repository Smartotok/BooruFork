// Checks the «Что нового» list: build numbers unique and newest first, every block has text.
// Usage: node scripts/ci/check-whatsnew.mjs   (exit code 1 on problems)
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/services/whatsNew.js', import.meta.url), 'utf8');
const titles = [...src.matchAll(/title: 'Build (\d+) · ([^']*)'/g)];
const problems = [];
const seen = new Set();
let prev = Infinity;
for (const [, num] of titles) {
  const n = Number(num);
  if (seen.has(n)) problems.push(`Build ${n} appears twice`);
  if (n >= prev) problems.push(`Build ${n} is not older than the block above it`);
  seen.add(n); prev = n;
}
for (const m of titles) {
  const rest = src.slice(m.index + m[0].length, m.index + m[0].length + 4000);
  const next = rest.indexOf("title: 'Build");
  const part = next === -1 ? rest : rest.slice(0, next);
  if (!/items: \[\s*'/.test(part)) problems.push(`Build ${m[1]} has no items`);
}
if (!titles.length) problems.push('no build blocks found');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`ok: ${titles.length} build blocks`);
