/*
 * English <-> Russian pairs for every piece of text in the app. The app's
 * own source text is English (and a few newer screens are written in
 * Russian), so each pair works in both directions: in Russian mode the
 * English side is replaced, in English mode the Russian side is.
 * Keys are matched after trimming and collapsing whitespace.
 */
export const PAIRS = [
  // Navigation
  ['Feed', 'Лента'], ['Profile', 'Профиль'], ['Settings', 'Настройки'], ['Back', 'Назад'], ['Close', 'Закрыть'],
  ['More', 'Ещё'], ['More options', 'Другие действия'], ['Cancel', 'Отмена'], ['Save', 'Сохранить'],
  ['Copy backup text', 'Скопировать резервную копию'], ['Import from text', 'Импорт из текста'], ['Share backup', 'Поделиться копией'],
  ['Paste the backup text here', 'Вставьте сюда текст резервной копии'], ['Switch to the imported profile', 'Переключиться на импортированный профиль'],
  ['Backup copied. Paste it into a note or message to keep it.', 'Копия скопирована. Вставьте её в заметку или сообщение, чтобы сохранить.'],
  ['Нравится', 'Like'], ['Не то', 'Not this'], ['Избранное', 'Favorite'], ['Ещё', 'More'], ['Неизвестный автор', 'Unknown artist'],
  ['Отметьте, какие теги перенести. ai_generated, guro и coprophagia по умолчанию выключены.', 'Choose which tags to move over. ai_generated, guro and coprophagia are off by default.'],
  ['Прокрутка', 'Scrolling'], ['Видео', 'Video'], ['Просмотр', 'Viewing'], ['Теги', 'Tags'], ['В браузере', 'In browser'], ['Поделиться', 'Share'], ['Жалоба', 'Report'],
  ['Мета-теги', 'Meta tags'], ['Информация', 'Information'], ['Прячет кнопки, остаётся только арт', 'Hides the buttons, leaving only the art'],
  ['Показывать только арты с этими тегами.', 'Only show art with these tags.'], ['Скрывать арты с этими тегами.', 'Hide art with these tags.'],
  ['Стиль прокрутки', 'Scroll style'], ['Лента ↕', 'Feed ↕'], ['Свайп ↔', 'Swipe ↔'],
  ['Бесконечная лента: листайте вверх и вниз.', 'Endless feed: scroll up and down.'],
  ['Листайте пальцем влево и вправо: влево — следующий арт, вправо — предыдущий.', 'Swipe left and right: left for the next art, right for the previous one.'],
  ['Оценить +', 'Vote +'], ['Оценить −', 'Vote −'], ['Оценка + (поставлена)', 'Vote + (set)'], ['Оценка − (поставлена)', 'Vote − (set)'],
  ['Комментарии', 'Comments'], ['Добавить в любимое', 'Add to favorites'], ['Убрать из любимого', 'Remove from favorites'], ['Открыть историю тегов', 'Open tag history'],
  ['Копировать ссылку', 'Copy link'], ['Открыть в браузере', 'Open in browser'], ['Просмотр тегов', 'View tags'],
  ['Просмотреть оригинальное изображение', 'View original image'], ['Слайд-шоу', 'Slideshow'], ['Полный экран', 'Full screen'], ['Меню', 'Menu'], ['Режимы ленты', 'Feed modes'], ['Вставить текст вместо файла', 'Paste text instead of a file'], ['Импортировать текст', 'Import the text'], ['Только любимые авторы и похожие', 'Only favorite authors and similar'], ['Лента берёт арты только у авторов из «Любимых авторов» и похожих на них', 'The feed only uses the authors from Favorite authors and similar ones'], ['Сборники для вас', 'Collections for you'], ['Не менять рекомендации', 'Freeze recommendations'], ['Правила по тегам', 'Tag rules'], ['После «Не то» листать дальше', 'Advance after Dislike'], ['Дизлайк сразу открывает следующий арт', 'Dislike opens the next art right away'], ['Вернуть источники по умолчанию (Danbooru)', 'Restore default sources (Danbooru)'], ['Действия с тегом','Tag actions'], ['Больше','More'], ['Нравится','Like'], ['В поиск','To search'], ['Блок','Block'], ['Не нравится','Dislike'], ['Новых артов не нашлось (просмотренные скрыты). Попробуйте «Обновить».', 'No new arts found (viewed ones are hidden). Try Refresh.'], ['Показаны пулы с рейтингами:', 'Pools shown with ratings:'], ['Скрывает системные панели и кнопки приложения', 'Hides the system bars and the app buttons'], ['Остановить слайд-шоу', 'Stop slideshow'],
  ['Профиль Danbooru', 'Danbooru profile'], ['История тегов', 'Tag history'],
  ['Create', 'Создать'], ['Import', 'Импорт'], ['Retry', 'Повторить'], ['Done', 'Готово'], ['OK', 'ОК'],
  ['Add', 'Добавить'], ['Clear', 'Очистить'], ['Confirm', 'Подтвердить'], ['Refresh', 'Обновить'],
  ['Install', 'Установить'], ['Update', 'Обновить'], ['Ignore', 'Пропустить'], ['Try again', 'Повторить'],
  ['Got it', 'Понятно'], ['Decline', 'Отклонить'], ['Browse', 'Обзор'], ['Choose file', 'Выбрать файл'],
  ['Paste', 'Вставить'], ['Review', 'Проверить'], ['Configure', 'Настроить'], ['Open settings', 'Открыть настройки'],
  ['Open directly', 'Открыть напрямую'], ['Open in browser', 'Открыть в браузере'], ['View in Browser', 'Открыть в браузере'],
  ['Show less', 'Свернуть'], ['End', 'Закончить'],

  // Profile menu
  ['Posts you\'ve viewed', 'Просмотренные посты'], ['Posts you\'ve liked', 'Понравившиеся посты'],
  ['Posts you\'ve favorited', 'Избранные посты'], ['History', 'История'], ['Likes', 'Лайки'],
  ['Favorited Posts', 'Избранные посты'], ['Profile Settings', 'Настройки профиля'],
  ['Content, downloads, advanced', 'Контент, загрузки, дополнительно'], ['Profile Analytics', 'Аналитика профиля'],
  ['Recommendation insights', 'Как работают рекомендации'], ['Plugins', 'Плагины'],
  ['Turn plugins on or off and change their settings', 'Включение плагинов и их настройки'],
  ['Profiles', 'Профили'], ['Switch, create, or delete profiles', 'Переключить, создать или удалить профиль'],
  ['Поиск', 'Search'], ['Арты по тегу, плиткой', 'Arts by tag, as a grid'],
  ['Рекомендации', 'Recommendations'], ['Любимые и нелюбимые теги', 'Liked and disliked tags'],

  // Settings root + pages
  ['UI', 'Интерфейс'], ['Theme, colors, gestures', 'Тема, цвета, жесты'], ['Content', 'Контент'],
  ['Sources, tags, ratings', 'Источники, теги, рейтинги'], ['Download', 'Загрузки'],
  ['Save location, auto-download', 'Папка сохранения, автозагрузка'], ['Advanced', 'Дополнительно'],
  ['Debug, history, clear data', 'Отладка, история, очистка данных'],
  ['Sources', 'Источники'], ['Select booru sources to search from', 'Выберите источники для поиска'],
  ['Reported & Blocked', 'Жалобы и блокировки'], ['Reported posts, artists, and uploaders', 'Посты, художники и авторы, на которых вы пожаловались'],
  ['Your activity', 'Ваша активность'], ['Discover', 'Открытия'], ['Danbooru', 'Danbooru'], ['App', 'Приложение'],
  ['Language', 'Язык'], ['Language of the app menus', 'Язык меню приложения'],

  // Theme / feed UI
  ['Theme', 'Тема'], ['Pick a preset, or build your own with custom colors and fonts. Changes apply instantly.', 'Выберите готовую тему или соберите свою с цветами и шрифтами. Изменения применяются сразу.'],
  ['Font', 'Шрифт'], ['Used across the whole app', 'Применяется во всём приложении'], ['Reset custom theme', 'Сбросить свою тему'],
  ['Feed Buttons, Gestures & Animations', 'Кнопки, жесты и анимации ленты'],
  ['Choose which action buttons the feed shows, which gestures are armed — every gesture and button works on its own, there is no master mode — and the feedback drawn over a post\'s media.', 'Выберите, какие кнопки показывает лента, какие жесты включены (каждый работает отдельно) и какая анимация рисуется поверх поста.'],
  ['Action buttons', 'Кнопки действий'], ['Gestures', 'Жесты'], ['Feedback animations', 'Анимации отклика'],
  ['Like Animation', 'Анимация лайка'], ['White hearts when a post is liked, a muted falling heart when the like is removed', 'Белые сердечки при лайке, приглушённое падающее сердце при снятии'],
  ['Dislike Animation', 'Анимация дизлайка'], ['Thumbs down when a post is disliked, a muted one when it is removed', 'Палец вниз при дизлайке, приглушённый при снятии'],
  ['Favorite Animation', 'Анимация избранного'], ['Star when a post is favorited, a muted falling star when it is removed', 'Звезда при добавлении в избранное, приглушённая падающая при снятии'],
  ['Why This Post', 'Почему этот пост'], ['Says why a discovery post was picked, like "Because you liked Genshin Impact". Hidden in focus mode', 'Объясняет, почему выбран пост из подборки, например «Потому что вам понравился Genshin Impact». Скрыто в режиме фокуса'],
  ['Like button', 'Кнопка лайка'], ['Heart button in the feed', 'Кнопка-сердце в ленте'],
  ['Dislike button', 'Кнопка дизлайка'], ['Thumbs-down button in the feed', 'Кнопка «палец вниз» в ленте'],
  ['Favorite button', 'Кнопка избранного'], ['Star button in the feed', 'Кнопка-звезда в ленте'],
  ['Double-Tap to Like', 'Лайк двойным касанием'], ['Double-tap a post to like it', 'Дважды коснитесь поста, чтобы поставить лайк'],
  ['Swipe Right to Favorite', 'Свайп вправо — в избранное'], ['Swipe a post right to add it to favorites', 'Смахните пост вправо, чтобы добавить в избранное'],
  ['Swipe Left to Dislike', 'Свайп влево — дизлайк'], ['Swipe a post left to dislike it', 'Смахните пост влево, чтобы поставить дизлайк'],
  ['Hold to Seek Video', 'Удержание для перемотки видео'], ['Hold a video for a second to pause, then drag left or right to scrub', 'Удерживайте видео секунду, чтобы поставить на паузу, затем тяните влево или вправо для перемотки'],
  ['Background', 'Фон'], ['Main app background', 'Основной фон приложения'], ['Surface', 'Поверхности'], ['Cards, panels, inputs', 'Карточки, панели, поля'],
  ['Text', 'Текст'], ['Primary text color', 'Основной цвет текста'], ['Accent', 'Акцент'], ['Buttons, links, highlights', 'Кнопки, ссылки, выделения'],

  // Content settings
  ['Avoided Query Tags', 'Исключаемые теги запросов'], ['These tags are excluded from search queries to prevent generic results. Separate with spaces.', 'Эти теги не попадают в поисковые запросы, чтобы результаты не были слишком общими. Разделяйте пробелами.'],
  ['Reset to Defaults', 'Сбросить по умолчанию'], ['Save Tags', 'Сохранить теги'], ['Tag Query Overrides', 'Правила запросов по тегам'],
  ['Modify every search query right before it is sent to the booru source, and check every post that comes back. Separate tags with spaces.', 'Изменяют каждый запрос перед отправкой в источник и проверяют каждый полученный пост. Разделяйте теги пробелами.'],
  ['Always Include', 'Всегда добавлять'], ['Added to the query if not already present.', 'Добавляется в запрос, если его там ещё нет.'],
  ['Never Include', 'Никогда не добавлять'], ['Removed from the query before it is sent.', 'Удаляется из запроса перед отправкой.'],
  ['Never Include Classifications', 'Скрываемые классификации'], ['Posts the source classifies this way are never shown.', 'Посты, которые источник относит к этим классам, не показываются.'],
  ['Save Overrides', 'Сохранить правила'], ['Ratings', 'Рейтинги'], ['Which ratings the feed shows. General is on by default.', 'Какие рейтинги показывает лента. По умолчанию включён General.'],
  ['Booru Sources', 'Источники Booru'], ['Select one or more sources to search from. Aggregating multiple sources may be slower.', 'Выберите один или несколько источников. Поиск по нескольким может быть медленнее.'],
  ['Images Only', 'Только изображения'], ['API Auth Required', 'Нужна авторизация API'], ['Authentication (Optional)', 'Авторизация (необязательно)'],
  ['Testing...', 'Проверка...'], ['Test Authentication', 'Проверить авторизацию'], ['Danbooru Type', 'Тип Danbooru'], ['Gelbooru Type', 'Тип Gelbooru'], ['Moebooru Type', 'Тип Moebooru'],
  ['Add Source', 'Добавить источник'], ['Test Authentication (All Sources)', 'Проверить авторизацию (все источники)'], ['Save Sources', 'Сохранить источники'],
  ['Authentication Test Results', 'Результаты проверки авторизации'], ['Configure Authentication', 'Настройка авторизации'], ['User ID', 'ID пользователя'], ['API Key', 'API-ключ'],
  ['Name (e.g. MyBooru)', 'Название (например, MyBooru)'], ['URL (e.g. https://site.com)', 'Адрес (например, https://site.com)'],
  ['e.g. 1girl, solo, comic...', 'например: 1girl, solo, comic...'], ['e.g. meme animated...', 'например: meme animated...'], ['e.g. meme comic...', 'например: meme comic...'],
  ['Reported Posts', 'Жалобы на посты'], ['Posts you\'ve reported and blocked from the feed', 'Посты, на которые вы пожаловались и которые скрыты из ленты'],
  ['Reported Artists', 'Жалобы на художников'], ['Posts with these artist tags never appear in your feed.', 'Посты с этими тегами художников не появятся в ленте.'],
  ['No reported artists.', 'Жалоб на художников нет.'], ['Reported Uploaders', 'Жалобы на авторов загрузок'], ['Posts uploaded by these users never appear in your feed.', 'Посты этих пользователей не появятся в ленте.'],
  ['No reported uploaders.', 'Жалоб на авторов нет.'], ['You haven\'t reported any posts.', 'Вы ещё ни на что не жаловались.'], ['Add artist tag...', 'Добавить тег художника...'], ['Add uploader name...', 'Добавить имя автора...'],

  // Download / advanced
  ['Download Location', 'Папка загрузок'], ['Choose where downloaded files are saved.', 'Выберите, куда сохранять файлы.'],
  ['Leave empty to use the default: a BooruRamen folder inside your Downloads folder.', 'Оставьте пустым: будет использована папка BooruRamen внутри «Загрузок».'],
  ['Save Liked Posts', 'Сохранять понравившиеся'], ['Automatically download all posts you like.', 'Автоматически скачивать все посты, которые вы лайкнули.'],
  ['Save Favorited Posts', 'Сохранять избранные'], ['Automatically download all posts you favorite.', 'Автоматически скачивать все посты из избранного.'],
  ['Separate Folders', 'Отдельные папки'], ['Organize downloads into Liked/ and Favorited/ subfolders.', 'Раскладывать загрузки по подпапкам Liked/ и Favorited/.'],
  ['Debug Mode', 'Режим отладки'], ['Show recommendation analytics overlay', 'Показывать наложение с аналитикой рекомендаций'],
  ['Disable View History', 'Отключить историю просмотров'], ['Disabling view history may cause the feed to show previously viewed posts', 'Без истории просмотров лента может снова показывать уже виденные посты'],
  ['Check for Updates', 'Проверить обновления'], ['Refresh your feed', 'Обновить ленту'], ['Clear History', 'Очистить историю'], ['Clear Likes', 'Очистить лайки'],
  ['Clear Favorites', 'Очистить избранное'], ['Clear Downloads Folder', 'Очистить папку загрузок'], ['Clear All Data', 'Удалить все данные'],
  ['Start fresh?', 'Начать заново?'], ['We\'ll reset your recommendations so you can discover new content. Your history, likes, and favorites won\'t be touched.', 'Мы сбросим рекомендации, чтобы вы нашли новое. История, лайки и избранное не изменятся.'],
  ['Keep Current', 'Оставить как есть'], ['Start Fresh', 'Начать заново'], ['Licensed under', 'Лицензия'],

  // Feed sidebar
  ['Auto-scroll', 'Автопрокрутка'], ['Seconds between scrolls', 'Секунд между прокрутками'], ['Wait for video to finish', 'Ждать конца видео'],
  ['Disable scroll animation', 'Отключить анимацию прокрутки'], ['Autoplay Videos', 'Автовоспроизведение видео'], ['Loop Videos', 'Зациклить видео'],
  ['Focus mode', 'Режим фокуса'], ['Start Videos Muted', 'Видео без звука'], ['Media Type', 'Тип медиа'], ['Images', 'Изображения'], ['Videos', 'Видео'],
  ['Whitelist Tags', 'Обязательные теги'], ['Blacklist Tags', 'Чёрный список тегов'], ['Apply Settings', 'Применить настройки'], ['Add tag...', 'Добавить тег...'],
  ['No posts found', 'Посты не найдены'], ['Try adjusting your filters', 'Попробуйте изменить фильтры'],

  // Post details / viewer
  ['Post Details', 'Сведения о посте'], ['Information', 'Информация'], ['Uploader', 'Автор загрузки'], ['Date', 'Дата'], ['Approver', 'Одобрил'], ['Size', 'Размер'],
  ['Source', 'Источник'], ['Rating', 'Рейтинг'], ['Score', 'Счёт'], ['Favorites', 'Избранное'], ['Status', 'Статус'], ['Share', 'Поделиться'], ['Copied!', 'Скопировано!'],
  ['Report/Block', 'Пожаловаться / заблокировать'], ['Artist Tags', 'Теги художников'], ['Copyright Tags', 'Теги произведений'], ['Character Tags', 'Теги персонажей'],
  ['General Tags', 'Общие теги'], ['Meta Tags', 'Мета-теги'], ['All Tags', 'Все теги'], ['Share post', 'Поделиться постом'], ['Copy link', 'Скопировать ссылку'],
  ['No posts to display.', 'Нет постов для показа.'], ['Unable to display media.', 'Не удалось показать медиа.'],
  ['Select what to report. Blocked content will no longer appear in your feed.', 'Выберите, на что пожаловаться. Заблокированное больше не появится в ленте.'],
  ['This post', 'Этот пост'], ['Artist:', 'Художник:'], ['Uploader:', 'Автор:'], ['All of the above', 'Всё перечисленное'],
  ['Comments', 'Комментарии'], ['Loading comments...', 'Загрузка комментариев...'], ['No comments yet', 'Комментариев пока нет'],
  ['View on source site', 'Открыть на сайте источника'], ['View all comments on source site', 'Все комментарии на сайте источника'],
  ['Deep Dive', 'Глубокое погружение'], ['Active', 'Активно'], ['Deep Dive from this post', 'Глубокое погружение от этого поста'], ['Start Deep Dive', 'Начать глубокое погружение'],
  ['DeepDive Active', 'Глубокое погружение включено'], ['End Deep Dive', 'Закончить погружение'],

  // Profiles
  ['Each profile keeps its own recommendations, history, likes, favorites and settings. Tap a profile to switch to it. Long press a profile to delete it.', 'У каждого профиля свои рекомендации, история, лайки, избранное и настройки. Коснитесь профиля, чтобы переключиться. Удерживайте, чтобы удалить.'],
  ['New Profile', 'Новый профиль'], ['Export all', 'Экспортировать все'], ['This permanently deletes the profile and everything it contains — its recommendations, history, likes, favorites, reports and settings.', 'Профиль будет удалён навсегда вместе со всем содержимым: рекомендациями, историей, лайками, избранным, жалобами и настройками.'],
  ['This action is irreversible.', 'Это действие нельзя отменить.'], ['Switching profile…', 'Переключение профиля…'], ['Profile name', 'Название профиля'], ['Edit profile', 'Изменить профиль'],
  ['Export profile', 'Экспортировать профиль'], ['Delete profile', 'Удалить профиль'],

  // Analytics
  ['Your Taste', 'Ваши вкусы'], ['What you like, how you engage, and why the feed thinks so. Built from your activity on this device.', 'Что вам нравится, как вы пользуетесь лентой и почему лента так решила. Строится по вашей активности на этом устройстве.'],
  ['Written from your interactions with fixed rules, not an AI model. Deep Dives are left out, and your avoided tags are ignored.', 'Составлено по вашим действиям по фиксированным правилам, без ИИ. Глубокие погружения не учитываются, исключаемые теги игнорируются.'],
  ['Your tag map', 'Карта ваших тегов'], ['The tags you respond to most, linked when you enjoy them together. Tap one to see why it\'s here.', 'Теги, на которые вы реагируете чаще всего; связаны, если нравятся вместе. Коснитесь тега, чтобы увидеть почему он здесь.'],
  ['Not enough engaged posts to draw a map yet.', 'Пока мало постов, чтобы построить карту.'], ['Engaged with this', 'Реакции на этот тег'], ['Your average', 'В среднем у вас'],
  ['Often enjoyed with', 'Часто нравится вместе с'], ['Pick a tag on the map.', 'Выберите тег на карте.'], ['Nothing stands out yet.', 'Пока ничего не выделяется.'],
  ['How you engage', 'Как вы пользуетесь'], ['What you do besides scrolling', 'Что вы делаете, кроме прокрутки'], ['Only scrolling so far.', 'Пока только прокрутка.'],
  ['When you browse', 'Когда вы заходите'], ['What\'s changing', 'Что меняется'], ['How the feed is doing', 'Как справляется лента'],
  ['Last 30 days. Ranking accuracy is the chance a post you engaged with had been ranked above one you skipped.', 'Последние 30 дней. Точность ранжирования — вероятность, что пост, с которым вы взаимодействовали, стоял выше пропущенного.'],
  ['Posts shown', 'Показано постов'], ['Engaged', 'С реакцией'], ['Ranking accuracy', 'Точность ранжирования'], ['Likes per 100 posts', 'Лайков на 100 постов'],
  ['Discovery picks vs your usual', 'Подборки открытий и привычное'], ['Engaged by how the post was found', 'Реакции по способу подбора поста'],
  ['Posts seen', 'Просмотрено постов'], ['Held your attention', 'Удержали внимание'], ['Skipped quickly', 'Быстро пропущены'], ['Enjoyed without a like', 'Понравились без лайка'],
  ['Clips watched to the end', 'Видео досмотрены до конца'], ['Typical look at an image', 'Обычное время на картинку'], ['New this week', 'Новое за неделю'],
  ['Warming up to', 'Начинает нравиться'], ['Gone quiet', 'Затихло'],

  // Plugins
  ['Browse plugins', 'Каталог плагинов'], ['Looking on GitHub…', 'Поиск на GitHub…'], ['No plugins were found.', 'Плагины не найдены.'], ['Open Plugins', 'Открыть плагины'],
  ['This plugin page is no longer available.', 'Эта страница плагина больше недоступна.'], ['This page failed to load. The error is shown on the Plugins page.', 'Страница не загрузилась. Ошибка показана на странице плагинов.'],
  ['No plugins are installed.', 'Плагины не установлены.'], ['Find plugins shared on GitHub and install them in one tap.', 'Найдите плагины на GitHub и установите одним касанием.'],
  ['Install a plugin', 'Установить плагин'], ['This plugin has no settings.', 'У этого плагина нет настроек.'],
  ['Reset tally', 'Сбросить счёт'],

  // Updates, AI tagging, Cloudflare
  ['Checking for updates…', 'Проверка обновлений…'], ['Update available', 'Доступно обновление'], ['Downloading update…', 'Скачивание обновления…'], ['Installing update…', 'Установка обновления…'],
  ['Allow installs to continue', 'Разрешите установку'], ['You\'re up to date', 'У вас последняя версия'], ['Update failed', 'Не удалось обновить'],
  ['AI Image Tagging', 'ИИ-теги для изображений'], ['Add missing tags locally in the background. Requires a 468 MB model download.', 'Добавляет недостающие теги на устройстве в фоне. Нужно скачать модель 468 МБ.'],
  ['Complete the check', 'Пройти проверку'], ['Not now', 'Не сейчас'], ['Continue browsing', 'Продолжить просмотр'], ['Retry download', 'Повторить загрузку'],
  ['Accept & download', 'Принять и скачать'], ['Model download progress', 'Ход загрузки модели'],
  ['Download a local AI model to add missing image tags and help personalize your feed?', 'Скачать локальную ИИ-модель, чтобы добавлять недостающие теги и лучше подбирать ленту?'],
  ['You can enable AI tagging in Profile Settings → Content at any time.', 'ИИ-теги можно включить позже: Настройки профиля → Контент.'],
  ['You can keep browsing while this finishes.', 'Можно продолжать просмотр, пока идёт загрузка.'],
  ['AI tagging is ready. It will enrich images in the background as you browse.', 'ИИ-теги готовы. Они будут дополнять изображения в фоне.'],

  // New screens (source text is Russian)
  ['Мне нравятся', 'I like'], ['Мне не нравятся', 'I don\'t like'], ['Пока пусто', 'Nothing yet'], ['Здесь пока пусто', 'Nothing here yet'],
  ['Ничего не найдено', 'Nothing found'], ['Загрузка…', 'Loading…'], ['Искать', 'Search'], ['Добавить', 'Add'], ['Продолжить', 'Continue'],
  ['Источники:', 'Sources:'], ['Профиль Danbooru', 'Danbooru profile'], ['Показать', 'Show'], ['Другой пользователь', 'Another user'],
  ['Комментарии', 'Comments'], ['Профиль', 'Profile'], ['Изучать', 'Explore'], ['Пулы', 'Pools'], ['Форум', 'Forum'], ['Художники', 'Artists'],
  ['Избранные', 'Favorites'], ['Избранные сборники', 'Favorite groups'], ['Поисковые запросы', 'Saved searches'], ['Чёрный список тегов', 'Tag blacklist'],
  ['Загрузки', 'Uploads'], ['Новое', 'New'], ['Популярное', 'Popular'], ['На сайте с', 'Member since'],
  ['Загружено постов', 'Posts uploaded'], ['Избранных постов', 'Favorite posts'], ['Правок тегов', 'Tag edits'], ['Правок заметок', 'Note edits'],
  ['Комментариев', 'Comments'], ['Сообщений на форуме', 'Forum posts'], ['Правок вики', 'Wiki edits'], ['Правок художников', 'Artist edits'], ['Правок пулов', 'Pool edits'],
  ['Положительных отзывов', 'Positive feedback'], ['Отрицательных отзывов', 'Negative feedback'],
  ['Название пула', 'Pool name'], ['Имя художника', 'Artist name'], ['Имя пользователя', 'User name'], ['Тег', 'Tag'], ['Добавить тег…', 'Add tag…'],
  ['Тег, например hatsune_miku', 'Tag, e.g. hatsune_miku'], ['Сохранённый поиск', 'Saved search'], ['Художник', 'Artist'], ['Закрыть', 'Close'],
  ['Мне нравятся', 'I like'],
];

// Text with numbers in it: [pattern, English, Russian]; $1.. are the captures
export const PATTERNS = [
  [/^(\d+) постов$/, '$1 posts', '$1 постов'],
  [/^Ответов: (\d+)$/, 'Replies: $1', 'Ответов: $1'],
  [/^Добавить (\d+) тег\(ов\) в приложение$/, 'Add $1 tag(s) to the app', 'Добавить $1 тег(ов) в приложение'],
];
