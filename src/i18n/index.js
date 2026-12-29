/* eslint-disable no-control-regex -- regexes below match control codes on purpose */
/*
 * Interface language (English or Russian). The app's text lives in the
 * templates, so instead of wrapping every string this watches the page and
 * swaps any text that has an entry in the dictionary. Works in both
 * directions, and for text, placeholders, titles and aria labels.
 */
import { PAIRS, PATTERNS } from './dictionary.js';

const STORAGE_KEY = 'booruramen.language';
const ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];

const norm = value => String(value).replace(/\s+/g, ' ').trim();
const maps = { en: new Map(), ru: new Map() }; // text -> text in that language
const hasCyrillic = value => /[А-Яа-яЁё]/.test(value);
for (const [first, second] of PAIRS) {
  // A pair may be written either way round; sort out which side is Russian
  const [en, ru] = hasCyrillic(first) && !hasCyrillic(second) ? [second, first] : [first, second];
  const e = norm(en.replace(/&amp;/g, '&')), r = norm(ru);
  if (!maps.ru.has(e)) maps.ru.set(e, r);
  if (!maps.en.has(r)) maps.en.set(r, e);
}

function detect() {
  const lang = String((typeof navigator !== 'undefined' && navigator.language) || 'en').toLowerCase();
  return /^(ru|uk|be)/.test(lang) ? 'ru' : 'en';
}

let current = 'en';
try { current = localStorage.getItem(STORAGE_KEY) || detect(); } catch { current = detect(); }
if (current !== 'en' && current !== 'ru') current = 'en';

export function getLanguage() { return current; }

// Own names for interface text ("Лента" -> "Моя лента"), set in Settings → UI
const NAMES_KEY = 'booru-ui-names';
let customNames = new Map();
export function loadCustomNames() {
  try {
    const obj = JSON.parse(localStorage.getItem(NAMES_KEY) || '{}');
    customNames = new Map(Object.entries(obj && typeof obj === 'object' ? obj : {}).map(([k, v]) => [norm(k), String(v)]).filter(([k, v]) => k && v.trim()));
  } catch { customNames = new Map(); }
  return Object.fromEntries(customNames);
}
export function saveCustomNames(obj) {
  const clean = {};
  for (const [k, v] of Object.entries(obj || {})) if (norm(k) && String(v).trim()) clean[norm(k)] = String(v).trim().slice(0, 40);
  try { localStorage.setItem(NAMES_KEY, JSON.stringify(clean)); } catch { /* ignore */ }
  loadCustomNames();
}
loadCustomNames();

/** Translate one piece of text into the current language (unchanged if unknown). */
const EMOJI_KEY = 'booru-hide-emoji';
export function emojiHidden() { try { return localStorage.getItem(EMOJI_KEY) === 'on'; } catch { return false; } }
export function setEmojiHidden(on) { try { localStorage.setItem(EMOJI_KEY, on ? 'on' : 'off'); } catch { /* ignore */ } }
const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]+\s?/gu;
let hideEmoji = emojiHidden();

/** The "no emoji" switch only applies on the feed and the profile screens; everywhere else emoji stay. */
function emojiScope() { try { const p = window.location.pathname.replace(/\/+$/, '') || '/'; return p === '/' || p === '/profile'; } catch { return true; } }

export function t(text) {
  const out = tText(text);
  if (!hideEmoji || typeof out !== 'string' || !emojiScope()) return out;
  const clean = out.replace(EMOJI_RE, '');
  return clean.trim() ? clean : out;
}

function tText(text) {
  const key = norm(text);
  if (!key) return text;
  const hit = maps[current].get(key);
  let result = hit;
  if (result === undefined) {
    for (const [pattern, en, ru] of PATTERNS) {
      if (pattern.test(key)) { result = key.replace(pattern, current === 'ru' ? ru : en); break; }
    }
  }
  const shown = result === undefined ? key : result;
  if (customNames.has(key) || customNames.has(shown)) { const own0 = customNames.get(key) ?? customNames.get(shown); return String(text).match(/^\s*/)[0] + own0 + String(text).match(/\s*$/)[0]; }
  // eslint-disable-next-line no-constant-condition -- kept switched off on purpose
  if (false) { const own = customNames.get(shown); return String(text).match(/^\s*/)[0] + own + String(text).match(/\s*$/)[0]; }
  if (result === undefined || result === key) return text;
  // Keep the surrounding whitespace of the original
  const lead = String(text).match(/^\s*/)[0], trail = String(text).match(/\s*$/)[0];
  return lead + result + trail;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
const textState = new WeakMap(); // text node -> { shown } (what we last wrote)

function translateTextNode(node) {
  const parent = node.parentElement;
  if (!parent || SKIP_TAGS.has(parent.tagName) || parent.closest('[data-no-i18n]')) return;
  const value = node.nodeValue;
  const translated = t(value);
  if (translated !== value) {
    textState.set(node, { shown: translated });
    node.nodeValue = translated;
  }
}

function translateElement(el) {
  if (el.closest && el.closest('[data-no-i18n]')) return;
  for (const name of ATTRIBUTES) {
    const value = el.getAttribute && el.getAttribute(name);
    if (value) {
      const translated = t(value);
      if (translated !== value) el.setAttribute(name, translated);
    }
  }
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) { translateTextNode(root); return; }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (SKIP_TAGS.has(root.tagName)) return;
  translateElement(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) translateTextNode(node);
    else if (!SKIP_TAGS.has(node.tagName)) translateElement(node);
    node = walker.nextNode();
  }
}

let observer = null;

export function startTranslator() {
  if (observer || typeof document === 'undefined') return;
  translateTree(document.body);
  observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'childList') mutation.addedNodes.forEach(translateTree);
      else if (mutation.type === 'characterData') translateTextNode(mutation.target);
      else if (mutation.type === 'attributes') translateElement(mutation.target);
    }
  });
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES,
  });
  document.documentElement.lang = current;
}

/** Switch language and re-translate everything on screen. */
export function setLanguage(lang) {
  if (lang !== 'en' && lang !== 'ru') return;
  current = lang;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage may be unavailable */ }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    translateTree(document.body);
  }
}

// eslint-disable-next-line no-control-regex -- matches any non-ASCII character; the control codes are intended