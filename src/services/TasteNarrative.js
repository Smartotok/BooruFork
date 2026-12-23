/**
 * TasteNarrative.js
 * Writes the taste analysis up as plain sentences, with rules and templates
 * (no language model). Every sentence is backed by a number from
 * TasteAnalysis, and a sentence is only written when its evidence is strong
 * enough to be worth saying.
 */

export const MIN_IMPRESSIONS_FOR_STORY = 15;

const pct = value => `${Math.round(value * 100)}%`;

/** "zenless_zone_zero" -> "Zenless Zone Zero"; artists keep their handle. */
export function tagLabel(entry) {
  const tag = typeof entry === 'string' ? entry : entry.tag;
  const category = typeof entry === 'string' ? 'general' : entry.category;
  const spaced = tag.replace(/_/g, ' ').trim();
  if (category === 'copyright' || category === 'character') {
    return spaced.replace(/(^|[\s(])([a-z])/g, (_, lead, letter) => lead + letter.toUpperCase());
  }
  return spaced;
}

export function joinList(items, and = 'and') {
  const list = items.filter(Boolean);
  if (list.length <= 1) return list[0] || '';
  return `${list.slice(0, -1).join(', ')} ${and} ${list[list.length - 1]}`;
}

/** Russian plural: ruPlural(5, 'арт', 'арта', 'артов'). */
export function ruPlural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// Tag names inside sentences are wrapped in invisible markers carrying their
// category, so the page can colour them; splitSegments() takes them apart and
// plainText() drops them.
const OPEN = '\u0001', SEP = '\u0002', CLOSE = '\u0003';
// eslint-disable-next-line no-control-regex -- the markers are control characters on purpose
const MARKED = /\u0001([a-z]+)\u0002([^\u0003]*)\u0003/g;
export const markTag = entry => `${OPEN}${entry.category || 'general'}${SEP}${tagLabel(entry)}${CLOSE}`;

/** "You like ⟨Elden Ring⟩." -> [{ text: 'You like ' }, { text: 'Elden Ring', category: 'copyright' }, { text: '.' }] */
export function splitSegments(sentence) {
  const segments = [];
  let last = 0;
  for (const match of sentence.matchAll(MARKED)) {
    if (match.index > last) segments.push({ text: sentence.slice(last, match.index) });
    segments.push({ text: match[2], category: match[1] });
    last = match.index + match[0].length;
  }
  if (last < sentence.length) segments.push({ text: sentence.slice(last) });
  return segments;
}

export const plainText = sentence => sentence.replace(MARKED, '$2');

const names = (entries, and = 'and') => joinList(entries.map(markTag), and);
const plural = (entries, one, many) => (entries.length === 1 ? one : many);

function partOfDay(hour, ru) {
  if (hour < 5) return ru ? 'глубокой ночью' : 'late at night';
  if (hour < 12) return ru ? 'утром' : 'in the morning';
  if (hour < 17) return ru ? 'днём' : 'in the afternoon';
  if (hour < 21) return ru ? 'вечером' : 'in the evening';
  return ru ? 'ночью' : 'at night';
}

function clock(hour, ru) {
  if (ru) return `${hour}:00`;
  const suffix = hour < 12 ? 'am' : 'pm';
  return `${hour % 12 || 12}${suffix}`;
}

/**
 * @param {ReturnType<import('./TasteAnalysis.js').analyzeTaste>} analysis
 * @param {'en'|'ru'} lang
 * @returns {{ ready: boolean, sections: Array<{ title: string, sentences: string[] }> }}
 */
export function describeTaste(analysis, lang = 'en') {
  const ru = lang === 'ru';
  const L = (en, rus) => (ru ? rus : en);
  const and = ru ? 'и' : 'and';
  const nm = entries => names(entries, and);
  const { topByCategory, engagement, rising, fading, newInterests, avoidedTags, baseRate, deepDives } = analysis;
  if (engagement.impressions < MIN_IMPRESSIONS_FOR_STORY) {
    const n = engagement.impressions;
    return {
      ready: false,
      sections: [{ title: L('Still getting to know you', 'Мы только знакомимся'), sentences: [
        L(
          `So far you've looked at ${n} ${n === 1 ? 'post' : 'posts'}. After about ${MIN_IMPRESSIONS_FOR_STORY}, this page starts describing what you like and why.`,
          `Пока вы посмотрели ${n} ${ruPlural(n, 'арт', 'арта', 'артов')}. Примерно после ${MIN_IMPRESSIONS_FOR_STORY} здесь появится рассказ о том, что вам нравится и почему.`,
        ),
      ] }],
    };
  }

  const sections = [];

  // What you like
  const like = [];
  const series = topByCategory.copyright.slice(0, 3);
  const characters = topByCategory.character.slice(0, 2);
  const artists = topByCategory.artist.slice(0, 3);
  const themes = topByCategory.general.slice(0, 3);
  if (series.length && characters.length) like.push(L(`You mostly come here for ${nm(series)}, and especially ${nm(characters)}.`, `Вы чаще всего заходите ради ${nm(series)}, а особенно ради ${nm(characters)}.`));
  else if (series.length) like.push(L(`You mostly come here for ${nm(series)}.`, `Вы чаще всего заходите ради ${nm(series)}.`));
  else if (characters.length) like.push(L(`The characters you keep coming back to are ${nm(characters)}.`, `Персонажи, к которым вы возвращаетесь: ${nm(characters)}.`));
  if (artists.length) {
    const lead = artists[0];
    like.push(L(
      `Among artists, ${nm(artists)} land most reliably: you engage with ${pct(lead.rate)} of ${markTag(lead)}'s posts, against ${pct(baseRate)} of posts overall.`,
      `Среди авторов вам больше всего подходят ${nm(artists)}: вы откликаетесь на ${pct(lead.rate)} артов ${markTag(lead)}, а в среднем по всем артам — на ${pct(baseRate)}.`,
    ));
  }
  if (themes.length) like.push(ru
    ? `${series.length || characters.length ? 'Кроме конкретных серий, вас' : 'Вас'} тянет к темам: ${nm(themes)}.`
    : `${series.length || characters.length ? 'Beyond specific series, you' : 'You'} gravitate toward ${nm(themes)}.`);
  if (avoidedTags.length) {
    const worst = avoidedTags[0];
    like.push(L(
      `You reliably pass on ${nm(avoidedTags.slice(0, 3))}; you skipped ${pct(worst.skips / worst.impressions)} of the ${markTag(worst)} posts you were shown.`,
      `Вы стабильно пролистываете ${nm(avoidedTags.slice(0, 3))}: из показанных артов с тегом ${markTag(worst)} вы пропустили ${pct(worst.skips / worst.impressions)}.`,
    ));
  }
  if (like.length) sections.push({ title: L('What you like', 'Что вам нравится'), sentences: like });

  // How you engage
  const style = [];
  if (engagement.skipRate !== null) {
    if (engagement.skipRate >= 0.6) style.push(L(`You scroll fast and decide quickly: ${pct(engagement.skipRate)} of posts get less than a couple of seconds.`, `Вы листаете быстро и решаете сразу: ${pct(engagement.skipRate)} артов видите меньше пары секунд.`));
    else if (engagement.skipRate <= 0.3) style.push(L(`You take your time: only ${pct(engagement.skipRate)} of posts get skipped within a couple of seconds.`, `Вы никуда не спешите: быстро пролистываете только ${pct(engagement.skipRate)} артов.`));
    else style.push(L(`You give most posts a fair look, skipping about ${pct(engagement.skipRate)} of them within a couple of seconds.`, `Большинству артов вы даёте шанс, а быстро пролистываете около ${pct(engagement.skipRate)}.`));
  }
  if (engagement.silentShare !== null && engagement.positiveRate) {
    if (engagement.silentShare >= 0.5) style.push(L(`Most of what you enjoy, you never like: ${pct(engagement.silentShare)} of the posts that held your attention got no like or favourite, so the feed learns mostly from how long you stay.`, `Многое, что вам нравится, вы не лайкаете: ${pct(engagement.silentShare)} артов, которые вас задержали, остались без лайка и избранного. Поэтому лента учится в основном по тому, как долго вы смотрите.`));
    else style.push(L(`You're generous with likes: ${pct(1 - engagement.silentShare)} of the posts that held your attention also got a like or favourite.`, `Вы щедры на лайки: ${pct(1 - engagement.silentShare)} артов, которые вас задержали, получили лайк или избранное.`));
  }
  const { images, videos } = engagement;
  if (images.count >= 10 && videos.count >= 10) {
    const finish = videos.completionRate !== null
      ? L(`, and you watch ${pct(videos.completionRate)} of clips to the end${videos.rewatchRate >= 0.1 ? `, rewatching ${pct(videos.rewatchRate)}` : ''}`, `, а ${pct(videos.completionRate)} роликов досматриваете до конца${videos.rewatchRate >= 0.1 ? `, ${pct(videos.rewatchRate)} пересматриваете` : ''}`)
      : '';
    if (videos.positiveRate > images.positiveRate * 1.2) style.push(L(`Videos hold you better than images (${pct(videos.positiveRate)} engaged versus ${pct(images.positiveRate)})${finish}.`, `Видео держат вас лучше картинок (${pct(videos.positiveRate)} против ${pct(images.positiveRate)})${finish}.`));
    else if (images.positiveRate > videos.positiveRate * 1.2) style.push(L(`Images hold you better than videos (${pct(images.positiveRate)} engaged versus ${pct(videos.positiveRate)})${finish}.`, `Картинки держат вас лучше видео (${pct(images.positiveRate)} против ${pct(videos.positiveRate)})${finish}.`));
    else style.push(L(`Images and videos hold you about equally well${finish}.`, `Картинки и видео держат вас примерно одинаково${finish}.`));
  } else if (videos.count >= 10 && videos.completionRate !== null) {
    style.push(L(`You watch ${pct(videos.completionRate)} of clips to the end.`, `Вы досматриваете до конца ${pct(videos.completionRate)} роликов.`));
  }
  const { actions } = engagement;
  const deeds = ru
    ? [
      actions.download && `сохранили ${actions.download} ${ruPlural(actions.download, 'арт', 'арта', 'артов')}`,
      actions.share && `поделились ${actions.share}`,
      actions.revisit && `возвращались к артам ${actions.revisit} ${ruPlural(actions.revisit, 'раз', 'раза', 'раз')}`,
    ].filter(Boolean)
    : [
      actions.download && `saved ${actions.download} ${actions.download === 1 ? 'post' : 'posts'}`,
      actions.share && `shared ${actions.share}`,
      actions.revisit && `scrolled back for a second look ${actions.revisit} ${actions.revisit === 1 ? 'time' : 'times'}`,
    ].filter(Boolean);
  if (deeds.length) style.push(L(
    `You've ${joinList(deeds)}. The feed treats ${deeds.length === 1 ? 'that' : 'those'} as a stronger signal than a like.`,
    `Вы ${joinList(deeds, 'и')}. Для ленты это сильнее лайка.`,
  ));
  if (style.length) sections.push({ title: L('How you engage', 'Как вы пользуетесь'), sentences: style });

  // What's changing
  const change = [];
  if (newInterests.length) change.push(L(`New this week: ${nm(newInterests)}.`, `Новое на этой неделе: ${nm(newInterests)}.`));
  if (rising.length) change.push(L(`Lately you've been warming up to ${nm(rising.slice(0, 3))}.`, `В последнее время вам всё больше нравится: ${nm(rising.slice(0, 3))}.`));
  if (fading.length) change.push(L(
    `${nm(fading.slice(0, 3))} ${plural(fading.slice(0, 3), 'has', 'have')} gone quiet compared with last month; the feed will still bring ${plural(fading.slice(0, 3), 'it', 'them')} back now and then.`,
    `${nm(fading.slice(0, 3))}: интерес ослаб по сравнению с прошлым месяцем, но лента иногда будет их возвращать.`,
  ));
  if (deepDives.length) {
    const last = deepDives[deepDives.length - 1].post;
    const category = ['character', 'copyright', 'artist'].find(name => (last[`tag_string_${name}`] || '').trim());
    const anchor = category && last[`tag_string_${category}`].split(/\s+/).filter(Boolean)[0];
    const n = deepDives.length;
    change.push(L(
      `You've taken ${n} Deep ${n === 1 ? 'Dive' : 'Dives'}${anchor ? `, most recently around ${markTag({ tag: anchor, category })}` : ''}. Dives stay mostly separate from your feed.`,
      `Вы устроили ${n} ${ruPlural(n, 'глубокое погружение', 'глубоких погружения', 'глубоких погружений')}${anchor ? `, последнее — про ${markTag({ tag: anchor, category })}` : ''}. Погружения почти не влияют на обычную ленту.`,
    ));
  }
  if (change.length) sections.push({ title: L("What's changing", 'Что меняется'), sentences: change });

  // When you browse
  const rhythm = [];
  const total = engagement.hours.reduce((sum, count) => sum + count, 0);
  if (total >= 20) {
    let bestStart = 0, best = -1;
    for (let start = 0; start < 24; start++) {
      const windowCount = [0, 1, 2].reduce((sum, offset) => sum + engagement.hours[(start + offset) % 24], 0);
      if (windowCount > best) { best = windowCount; bestStart = start; }
    }
    const peak = (bestStart + 1) % 24;
    const posts = Math.round(engagement.sessions.medianPosts || 0);
    rhythm.push(L(
      `You browse most ${partOfDay(peak, false)}, around ${clock(peak, false)}${posts > 1 ? `, usually looking through about ${posts} posts at a time` : ''}.`,
      `Чаще всего вы листаете ${partOfDay(peak, true)}, около ${clock(peak, true)}${posts > 1 ? `, обычно просматривая примерно ${posts} ${ruPlural(posts, 'арт', 'арта', 'артов')} за раз` : ''}.`,
    ));
  }
  if (engagement.daysActive) {
    const minutes = Math.max(1, Math.round(engagement.activeMinutes));
    const d = engagement.daysActive;
    rhythm.push(L(
      `All told, you've spent about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} actually looking at posts, across ${d} ${d === 1 ? 'day' : 'days'}.`,
      `В сумме вы потратили около ${minutes} ${ruPlural(minutes, 'минуты', 'минут', 'минут')} на просмотр артов за ${d} ${ruPlural(d, 'день', 'дня', 'дней')}.`,
    ));
  }
  if (rhythm.length) sections.push({ title: L('When you browse', 'Когда вы листаете'), sentences: rhythm });

  // A sentence can open with a lower-case tag ("tree and outdoors have...").
  const capitalise = sentence => (sentence.startsWith(OPEN)
    // eslint-disable-next-line no-control-regex -- see MARKED
    ? sentence.replace(/^(\u0001[a-z]+\u0002)(.)/, (_, head, letter) => head + letter.toUpperCase())
    : sentence.charAt(0).toUpperCase() + sentence.slice(1));
  for (const section of sections) section.sentences = section.sentences.map(capitalise);
  return { ready: true, sections };
}

/** Short evidence line for one tag, e.g. "Liked 4 · watched 9 to the end · skipped 2 of 31". */
export function tagEvidence(entry, lang = 'en') {
  const a = entry.actions;
  const ru = lang === 'ru';
  return (ru ? [
    a.favorite && `в избранном ${a.favorite}`,
    a.like && `лайков ${a.like}`,
    a.download && `сохранено ${a.download}`,
    a.share && `отправлено ${a.share}`,
    a.revisit && `возвратов ${a.revisit}`,
    entry.completions && `досмотрено ${entry.completions}`,
    `отклик на ${entry.positives} из ${entry.impressions}`,
    entry.skips && `пропущено ${entry.skips}`,
  ] : [
    a.favorite && `favourited ${a.favorite}`,
    a.like && `liked ${a.like}`,
    a.download && `saved ${a.download}`,
    a.share && `shared ${a.share}`,
    a.revisit && `revisited ${a.revisit}`,
    entry.completions && `watched ${entry.completions} to the end`,
    `engaged with ${entry.positives} of ${entry.impressions}`,
    entry.skips && `skipped ${entry.skips}`,
  ]).filter(Boolean).join(' · ').replace(/^./, letter => letter.toUpperCase());
}
