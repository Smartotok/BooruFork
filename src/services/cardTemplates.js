// Character card templates: save a card's text fields and reuse them for a new character.
import { profileKey } from './profileKey.js';

const KEY = () => profileKey('booru-ai-card-templates');
const FIELDS = ['look', 'character', 'speech', 'callMe', 'limits'];
const MAX = 20;

export function loadCardTemplates() {
  try { const l = JSON.parse(localStorage.getItem(KEY()) || '[]'); return Array.isArray(l) ? l.filter(x => x && x.id && x.name) : []; } catch { return []; }
}
function store(list) { try { localStorage.setItem(KEY(), JSON.stringify(list.slice(-MAX))); } catch { /* ignore */ } }

/** Saves the text fields of a card (the name is not kept: the next character gets its own). */
export function saveCardTemplate(name, card) {
  const clean = String(name || '').trim().slice(0, 40);
  if (!clean) return null;
  const fields = {};
  for (const f of FIELDS) fields[f] = String((card && card[f]) || '').slice(0, 600);
  const list = loadCardTemplates();
  const t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: clean, fields };
  list.push(t);
  store(list);
  return t;
}

export function deleteCardTemplate(id) { store(loadCardTemplates().filter(t => t.id !== id)); }

/** Copies a template's text fields into a card, keeping the card's own name and avatar. */
export function applyCardTemplate(id, card) {
  const t = loadCardTemplates().find(x => x.id === id);
  if (!t) return card;
  return { ...card, ...t.fields };
}
