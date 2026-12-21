// "If this tag is there, then ..." rules for the recommended feed.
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
];

export function describeRule(rule) {
  switch (rule.kind) {
    case 'only': return `Только с «${rule.a}»`;
    case 'skip': return `Пропускать «${rule.a}»`;
    case 'ifThen': return `Если есть «${rule.a}», то нужен «${rule.b}»`;
    case 'both': return `Пропускать, если вместе «${rule.a}» и «${rule.b}»`;
    case 'ifNot': return `Если есть «${rule.a}», то без «${rule.b}»`;
    default: return '';
  }
}

export function isValidRule(rule) {
  const kind = RULE_KINDS.find(k => k.id === (rule && rule.kind));
  return !!kind && !!rule.a && (!kind.needsB || !!rule.b);
}

/** Does a post (Set of tags) pass every rule? */
export function passesRules(postTags, rules) {
  for (const rule of rules || []) {
    if (!isValidRule(rule)) continue;
    const hasA = postTags.has(rule.a);
    if (rule.kind === 'only' && !hasA) return false;
    if (rule.kind === 'skip' && hasA) return false;
    if (rule.kind === 'ifThen' && hasA && !postTags.has(rule.b)) return false;
    if (rule.kind === 'both' && hasA && postTags.has(rule.b)) return false;
    if (rule.kind === 'ifNot' && hasA && postTags.has(rule.b)) return false;
  }
  return true;
}
