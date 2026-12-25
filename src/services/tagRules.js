// "If this tag is there, then ..." rules for the recommended feed.
// Any tag field can hold alternatives joined with ~ (a~b = a or b) and groups joined
// with + (a+b = both a and b); they mix: "a+b~c" = (a and b) or c.
//   minOf  {a, n}   a post must have at least n of the tags listed in a
//   only   {a}      show only posts that have tag a
//   skip   {a}      skip posts that have tag a
//   ifThen {a, b}   a post with tag a must also have tag b, otherwise skip
//   ifNot  {a, b}   a post with tag a must not have tag b, otherwise skip

export const RULE_KINDS = [
  { id: 'only', label: 'Показывать только с тегом', needsB: false },
  { id: 'skip', label: 'Пропускать арты с тегом', needsB: false },
  { id: 'ifThen', label: 'Если есть тег… то нужен ещё', needsB: true },
  { id: 'both', label: 'Пропускать, если есть оба тега сразу', needsB: true },
  { id: 'ifNot', label: 'Если есть тег… то не должно быть', needsB: true },
  { id: 'minOf', label: 'Нужно минимум N из этих тегов', needsB: true, number: true },
];

const alt = t => String(t || '').split('~').map(g => g.split('+').join(' + ')).join(' или ');

export function describeRule(rule) {
  switch (rule.kind) {
    case 'only': return `Только с «${alt(rule.a)}»`;
    case 'skip': return `Пропускать «${alt(rule.a)}»`;
    case 'ifThen': return `Если есть «${alt(rule.a)}», то нужен «${alt(rule.b)}»`;
    case 'both': return `Пропускать, если вместе «${alt(rule.a)}» и «${alt(rule.b)}»`;
    case 'minOf': return `Минимум ${rule.b} из: ${alt(rule.a)}`;
    case 'ifNot': return `Если есть «${alt(rule.a)}», то без «${alt(rule.b)}»`;
    default: return '';
  }
}

export function isValidRule(rule) {
  const kind = RULE_KINDS.find(k => k.id === (rule && rule.kind));
  if (kind && kind.number) return !!rule.a && Number(rule.b) >= 1;
  return !!kind && !!rule.a && (!kind.needsB || !!rule.b);
}

/** A rule field may list alternatives with "~": "red_hair~blue_hair" matches either. */
const hasAny = (tags, field) => String(field || '').split('~').map(g => g.split('+').map(t => t.trim()).filter(Boolean)).filter(g => g.length).some(g => g.every(t => tags.has(t)));
const countOf = (tags, field) => new Set(String(field || '').split(/[~+]/).map(t => t.trim()).filter(Boolean)).size && [...new Set(String(field || '').split(/[~+]/).map(t => t.trim()).filter(Boolean))].filter(t => tags.has(t)).length;

/** Does a post (Set of tags) pass every rule? */
export function passesRules(postTags, rules) {
  for (const rule of rules || []) {
    if (!isValidRule(rule)) continue;
    if (rule.kind === 'minOf') { if (countOf(postTags, rule.a) < Number(rule.b)) return false; continue; }
    const hasA = hasAny(postTags, rule.a);
    if (rule.kind === 'only' && !hasA) return false;
    if (rule.kind === 'skip' && hasA) return false;
    if (rule.kind === 'ifThen' && hasA && !hasAny(postTags, rule.b)) return false;
    if (rule.kind === 'both' && hasA && hasAny(postTags, rule.b)) return false;
    if (rule.kind === 'ifNot' && hasA && hasAny(postTags, rule.b)) return false;
  }
  return true;
}
