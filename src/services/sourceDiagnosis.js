// Turns a raw connection error into a human hint (Russian) for the sources screen.
export function diagnoseSource({ message = '', online = true, hasKey = false, needsKey = false } = {}) {
  const m = String(message || '').toLowerCase();
  if (!online) return { code: 'offline', text: 'Нет интернета. Проверьте Wi-Fi или мобильные данные.' };
  if (needsKey && !hasKey) return { code: 'nokey', text: 'Нужен ключ: нажмите на значок ключа у источника и введите логин/ID и API-ключ.' };
  if (/\b401\b|unauthori|authentication|auth|api key|apikey|credential/.test(m)) {
    return { code: 'key', text: 'Сайт не принял логин или ключ. Проверьте их (значок ключа) и сохраните ещё раз.' };
  }
  if (/\b403\b|forbidden|cloudflare|captcha|challenge/.test(m)) {
    return { code: 'blocked', text: 'Сайт не пускает приложение (защита Cloudflare или блокировка провайдером). Помогает VPN или другая сеть.' };
  }
  if (/\b429\b|too many|rate/.test(m)) return { code: 'rate', text: 'Слишком много запросов. Подождите минуту и проверьте снова.' };
  if (/\b5\d\d\b|bad gateway|unavailable|maintenance/.test(m)) return { code: 'down', text: 'Сайт сейчас лежит или на обслуживании. Попробуйте позже.' };
  if (/timeout|timed out|abort|network|failed to fetch|dns|connect/.test(m)) {
    return { code: 'network', text: 'Сайт не отвечает: слабая сеть, блокировка провайдера или сайт недоступен. Попробуйте VPN или другую сеть.' };
  }
  return { code: 'unknown', text: message ? `Не удалось подключиться: ${message}` : 'Не удалось подключиться.' };
}
