import { describe, it, expect } from 'vitest';

describe('i18n', () => {

  it('translates in both directions', async () => {
    const i18n = await import('../src/i18n/index.js');
    i18n.setLanguage('ru');
    expect(i18n.t('Settings')).toBe('Настройки');
    expect(i18n.t('  Feed  ')).toBe('  Лента  ');
    expect(i18n.t('Профиль')).toBe('Профиль');
    expect(i18n.t('Not in the dictionary')).toBe('Not in the dictionary');
    expect(i18n.t('Ответов: 3')).toBe('Ответов: 3');
    i18n.setLanguage('en');
    expect(i18n.t('Настройки')).toBe('Settings');
    expect(i18n.t('Пулы')).toBe('Pools');
    expect(i18n.t('Ответов: 3')).toBe('Replies: 3');
    expect(i18n.t('Profile')).toBe('Profile');
  });

});
