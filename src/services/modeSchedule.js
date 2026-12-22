// Switch feed modes by the time of day: [{ from: '18:00', to: '23:59', modeId }].
const toMinutes = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

export function validSlot(slot) {
  return !!slot && toMinutes(slot.from) !== null && toMinutes(slot.to) !== null && !!slot.modeId;
}

/** The mode id the schedule asks for at `date`, or null when no slot applies. Slots may cross midnight. */
export function modeForTime(schedule, date = new Date()) {
  const now = date.getHours() * 60 + date.getMinutes();
  for (const slot of schedule || []) {
    if (!validSlot(slot)) continue;
    const from = toMinutes(slot.from);
    const to = toMinutes(slot.to);
    const inside = from <= to ? now >= from && now <= to : now >= from || now <= to;
    if (inside) return slot.modeId;
  }
  return null;
}
