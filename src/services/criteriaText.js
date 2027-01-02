// Turns the AI search query (booru tags) into a short readable sentence for the feed chip.
export function criteriaText(criteria) {
  const parts = String(criteria || '').split(/\s+/).filter(Boolean);
  const name = t => t.replace(/_/g, ' ');
  const want = [];
  const without = [];
  let rating = '';
  for (const t of parts) {
    if (t.startsWith('rating:')) rating = t.slice(7);
    else if (/^(order|status):/.test(t)) continue;
    else if (t.startsWith('-')) without.push(name(t.slice(1)));
    else want.push(name(t));
  }
  const out = [];
  if (want.length) out.push('ИИ искал: ' + want.join(', '));
  if (without.length) out.push('без: ' + without.join(', '));
  if (rating) out.push('рейтинг: ' + rating);
  return out.join(' · ').slice(0, 120);
}
