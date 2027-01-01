// What each feed gesture does (Boorusama-style: every gesture can be given any action).
export const GESTURE_ACTIONS = [
  { id: 'none', label: 'Ничего' },
  { id: 'like', label: 'Лайк' },
  { id: 'dislike', label: 'Дизлайк' },
  { id: 'favorite', label: 'Избранное' },
  { id: 'download', label: 'Скачать' },
  { id: 'menu', label: 'Меню арта' },
  { id: 'ai', label: 'ИИ помощник' },
  { id: 'strike', label: 'Быстрое зачеркивание' },
  { id: 'later', label: 'Смотреть позже' },
  { id: 'hideAuthor', label: 'Скрыть автора' },
  { id: 'next', label: 'Следующий арт' },
  { id: 'previous', label: 'Предыдущий арт' },
  { id: 'm_browser', label: 'Открыть в браузере' },
  { id: 'm_tags', label: 'Просмотр тегов' },
  { id: 'm_original', label: 'Оригинальное изображение' },
  { id: 'm_fullscreen', label: 'Полный экран' },
  { id: 'm_slideshow', label: 'Слайд-шоу' },
  { id: 'm_history', label: 'История тегов' },
  { id: 'm_profile', label: 'Профиль Danbooru' },
  { id: 'm_compare', label: 'Сравнить / отметить' },
  { id: 'm_why', label: 'Почему этот арт?' },
  { id: 'm_note', label: 'Заметка к арту' },
  { id: 'm_sameAuthor', label: 'Ещё арты этого автора' },
  { id: 'm_less', label: 'Меньше такого…' },
  { id: 'm_dbfav', label: 'Danbooru ⭐ (любимое на сайте)' },
  { id: 'm_subscribe', label: 'Подписаться на автора' },
];

// Long press on a grid tile: "select" keeps the old multi-select behaviour.
export const GRID_ACTIONS = [
  { id: 'select', label: 'Выбрать (несколько)' },
  { id: 'like', label: 'Лайк' },
  { id: 'dislike', label: 'Дизлайк' },
  { id: 'favorite', label: 'Избранное' },
  { id: 'download', label: 'Скачать' },
  { id: 'later', label: 'Смотреть позже' },
  { id: 'hideAuthor', label: 'Скрыть автора' },
];

export const GESTURE_NAMES = [
  { id: 'doubleTap', label: 'Двойное нажатие' },
  { id: 'swipeRight', label: 'Свайп вправо' },
  { id: 'swipeLeft', label: 'Свайп влево' },
  { id: 'longPress', label: 'Долгое нажатие на арт' },
  { id: 'gridLongPress', label: 'Долгое нажатие в плитке' },
];

export const DEFAULT_GESTURES = { doubleTap: 'like', swipeRight: 'favorite', swipeLeft: 'dislike', longPress: 'none', gridLongPress: 'select' };

const IDS = new Set([...GESTURE_ACTIONS, ...GRID_ACTIONS].map(a => a.id));

/** The action chosen for a gesture; unknown or missing values fall back to the default. */
export function actionFor(map, gesture) {
  const v = map && map[gesture];
  return IDS.has(v) ? v : (DEFAULT_GESTURES[gesture] || 'none');
}

/** The event the feed emits for an action (next/previous are handled in the feed itself). */
export const EVENT_FOR_ACTION = {
  like: 'post-like-request',
  dislike: 'post-dislike-request',
  favorite: 'post-favorite-request',
  download: 'post-download-request',
  menu: 'post-menu-request',
  ai: 'post-ai-request',
  strike: 'post-strike-request',
  later: 'post-later-request',
  hideAuthor: 'post-hide-author-request',
};
