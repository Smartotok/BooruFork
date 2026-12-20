import { describe, it, expect } from 'vitest';
import { passesRules, describeRule } from '../src/services/tagRules';

describe('tag rules', () => {
  const tags = new Set(['cat', 'smile']);
  it('applies each kind', () => {
    expect(passesRules(tags, [{ kind: 'only', a: 'cat' }])).toBe(true);
    expect(passesRules(tags, [{ kind: 'only', a: 'dog' }])).toBe(false);
    expect(passesRules(tags, [{ kind: 'skip', a: 'cat' }])).toBe(false);
    expect(passesRules(tags, [{ kind: 'ifThen', a: 'cat', b: 'smile' }])).toBe(true);
    expect(passesRules(tags, [{ kind: 'ifThen', a: 'cat', b: 'hat' }])).toBe(false);
    expect(passesRules(tags, [{ kind: 'ifThen', a: 'dog', b: 'hat' }])).toBe(true);
    expect(passesRules(tags, [{ kind: 'ifNot', a: 'cat', b: 'smile' }])).toBe(false);
  });
  it('ignores broken rules and describes the rest', () => {
    expect(passesRules(tags, [{ kind: 'ifThen', a: 'cat' }, null])).toBe(true);
    expect(describeRule({ kind: 'skip', a: 'x' })).toContain('x');
  });
});
