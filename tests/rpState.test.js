import { describe, it, expect, beforeEach } from 'vitest';
import { parseRpExtras, stateLine, saveRpState, loadRpState } from '../src/services/rpExtras.js';

const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };

describe('RP state parsing and lines', () => {
  beforeEach(() => { for (const k of Object.keys(mem)) delete mem[k]; });

  it('parses a state block with new fields and defaults missing ones', () => {
    const raw = '{"say":"Hi","state":{"status":"ok","inv":["меч"],"places":["Таверна: Элайна"],"decisions":["доверился Зайне"],"warn":[]}}';
    const ex = parseRpExtras(raw);
    expect(ex.state.places).toEqual(['Таверна: Элайна']);
    expect(ex.state.decisions).toEqual(['доверился Зайне']);
    expect(ex.state.links).toEqual([]);
    expect(ex.state.warn).toEqual([]);
  });

  it('ignores malformed field types instead of throwing', () => {
    const ex = parseRpExtras('{"state":{"places":"не массив","inv":null}}');
    expect(ex.state.places).toEqual([]);
    expect(ex.state.inv).toEqual([]);
  });

  it('stateLine mentions the map and decisions only when present', () => {
    const empty = stateLine(loadRpState());
    expect(empty).not.toContain('Карта сцены');
    const line = stateLine({ ...loadRpState(), places: ['Лес: Зайна'], decisions: ['сжёг письмо'] });
    expect(line).toContain('Карта сцены (кто где): Лес: Зайна');
    expect(line).toContain('сжёг письмо');
  });

  it('save and load round-trip keeps the list fields and caps lengths', () => {
    saveRpState({ status: 'x', inv: [], present: [], clock: '', goals: '', stats: [], actor: '', links: [], moods: [], memories: [], places: ['a'.repeat(300)], decisions: [], warn: ['w'] });
    const back = loadRpState();
    expect(back.places[0].length).toBe(120);
    expect(back.warn).toEqual(['w']);
  });
});
