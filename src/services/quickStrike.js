// Quick strike: the user marks places on an art and closes the sheet at once.
// The AI reads the marks in the background and keeps one short note about what he wants to see.
import { callAi, addNotes } from './aiAssistant.js';
import { readAiConfig } from './aiTaste.js';
import { addWish } from './aiWishes.js';
import { logAi } from './aiJournal.js';

const STRIKE_SYSTEM = `Пользователь быстро отметил места на арте: «＋» значит нравится, «−» не нравится (координаты в долях 0..1). Посмотри на арт и отметки и напиши одно короткое предложение по-русски: что он хочет видеть в таких артах или что ему важно (например «больше солнца», «не нравятся тёмные фоны»). Ответь только этим предложением.`;

export function strikeInBackground(description, image) {
  const cfg = readAiConfig();
  if (!cfg.key) return;
  callAi(cfg, STRIKE_SYSTEM, [{ role: 'user', content: String(description || '') }], image, 120)
    .then(reply => {
      const t = String(reply || '').trim().replace(/\s+/g, ' ').slice(0, 160);
      if (!t) return;
      addNotes([`быстрое зачёркивание: ${t}`]);
      logAi('зачёркивание', t);
      addWish(t).catch(() => { /* feed keeps its own queries */ });
    })
    .catch(() => { /* quiet: the marks are not lost, the note just is not made */ });
}
