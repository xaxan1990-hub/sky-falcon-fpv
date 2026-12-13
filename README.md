# Sky Falcon: FPV Strike

Тактический аркадный симулятор оператора БПЛА для Telegram Mini App. Чистый HTML5 + Canvas, без движков и внешних ассетов: карта, техника, эффекты и звук генерируются программно.

## Ссылки

- Mini App: https://t.me/sky_falcon_fpv_bot/play
- Бот: https://t.me/sky_falcon_fpv_bot
- Игра (GitHub Pages): https://xaxan1990-hub.github.io/sky-falcon-fpv/
- Репозиторий: https://github.com/xaxan1990-hub/sky-falcon-fpv

## Файлы

- `index.html` — разметка, HUD-слои, экраны Ангара и отчётов, подключение Telegram WebApp и AdsGram.
- `style.css` — тактический интерфейс, адаптив под мобильные экраны и safe-area Telegram.
- `game.js` — вся игра: генерация карты, дрон, цели, оружие, прокачка, реклама, сохранения.

## Запуск локально

```bash
python -m http.server 8080
```

Открыть `http://127.0.0.1:8080/sky-falcon-fpv/`.

На localhost реклама работает в тестовом режиме: 1 секунда и награда, без реальных блоков.

## Telegram

1. Создайте бота в @BotFather и Mini App с HTTPS-URL игры.
2. В `index.html` уже подключены:
   - `https://telegram.org/js/telegram-web-app.js`
   - `https://sad.adsgram.ai/js/sad.min.js`
3. Рекламные блоки уже подключены:

```js
const ADSGRAM_REWARDED_BLOCK_ID = "65244";
const ADSGRAM_INTERSTITIAL_BLOCK_ID = "int-65245";
const ADSGRAM_DEBUG = false;
const BOT_APP_URL = "https://t.me/sky_falcon_fpv_bot/play";
```

- Площадка AdsGram: `Sky Falcon`, PlatformID `61081`.
- Reward `65244`: экстренная батарея, ×2 на итогах, прототип боеголовки.
- Interstitial `int-65245`: каждый третий вылет, не чаще раза в 180 секунд.
- `BOT_APP_URL` — ссылка на Mini App для кнопки «Поделиться рекордом».

4. Разместите папку на HTTPS и укажите URL в BotFather.

## Управление

- **Телефон:** виртуальный джойстик появляется в месте касания в любой точке экрана.
- **ПК:** WASD / стрелки.
- **СБРОС** — микро-боеприпас, падает 0.8 сек со сносом по ветру, 2 заряда в начале (до 5 с прокачкой).
- **FPV-ПИКЕ** — финальная атака по ближайшей цели, удвоенные кредиты, завершает вылет.
- **C** — режим камеры: тактический / тепловизор / ночное видение.
- **M** — звук.
- Стрелка справа сверху — досрочно завершить вылет.

## Прогресс

- 5 улучшений по 10 уровней: батарея, двигатели, боекомплект, защита от РЭБ, оптика.
- Кредиты за цели и бонус за зачистку сектора.
- Каждый третий сектор — командный пункт (босс).
- Сохранение кредитов, сектора, улучшений и уничтоженных целей в `localStorage` и Telegram `CloudStorage` (Bot API 6.9+).
- Язык определяется по `Telegram.WebApp.initDataUnsafe.user.language_code`, затем по `navigator.language` (русский/английский).
