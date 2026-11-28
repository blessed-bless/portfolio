# Отчёт по редизайну портфолио

Четыре этапа. База на старте: `origin/cursor/portfolio-hero-and-home`, коммит `23d04c1` («Keep work cover previews crisp on hover»). Этапы 1–3 в эту базу не влиты. Проверка этапа 4 смотрела их вместе.

Репозиторий: [blessed-bless/portfolio](https://github.com/blessed-bless/portfolio).

| Этап | Ветка | Pull request | CI |
| --- | --- | --- | --- |
| 1. Структура главной и `/order/` | `redesign/1-structure` | [#6](https://github.com/blessed-bless/portfolio/pull/6) | 4 проверки, зелёные |
| 2. Шаблон кейса и фильтры | `redesign/2-cases` | [#7](https://github.com/blessed-bless/portfolio/pull/7) | 4 проверки, зелёные |
| 3. Кадр «Пашота», Смена, FleetKit, `/about/` | `redesign/3-hero` | [#8](https://github.com/blessed-bless/portfolio/pull/8), сложен на #6 | 4 проверки, зелёные |
| 4. Проверка выпуска | `redesign/4-qa` | [#10](https://github.com/blessed-bless/portfolio/pull/10) | 4 проверки, зелёные |

Превью Netlify: `rainbow-praline-65fd9a`.

---

## Этап 1. Структура главной и `/order/`

Ветка от `origin/cursor/portfolio-hero-and-home`. Главная собрана вокруг двух аудиторий: сначала бизнес, потом разработчики. Процесс, FAQ и разметка Service переехали на страницу заказа. Title, description, canonical, hreflang, цены и URL не менялись.

### Что изменилось

- H1: «Сайты с онлайн-записью, Telegram-боты и автоматизация для бизнеса». Английский: «Websites with online booking, Telegram bots and automation for business». Две строки и общий `aria-label` сохранены. Кегль H1 считается от ширины колонки, чтобы длинная строка переносилась по словам. На 390 px кегль прежний.
- Порядок главной, RU и EN: герой, только «Пашот» и «Смена» плюс «Все работы», услуги с ценами «от» и кнопкой на `/order/` (`#services`), строка FleetKit, короткий «Кто я» со ссылкой на `/about/`, лента канала, контакт.
- Stats и StackGrid с главной сняты, файлы компонентов остались. Строка про AI-агентов убрана из короткого блока услуг: там только услуги с ценой «от».
- Процесс вынесен в `src/components/Process.astro`, секция `id="process"`. На `/order/` и `/en/order/`: заголовок, услуги, процесс, FAQ, контакт.
- JSON-LD: главная — WebSite и Person; заказ — Service×4 и FAQPage. FAQPage по-прежнему отдаёт `Faq.astro`.
- Sitemap: `lastmod` для обоих `/order/` берётся из `src/components/OrderPage.astro`.
- Ссылок на старые якоря `#faq`, `#process` и `#stack` в палитре, шапке, футере и `hash-scroll.ts` не было.
- На `/en/` лента канала не рисуется, если посты на русском: `check.mjs` падает на кириллице. Компонент подключён.

### Коммиты

- `8a5ffe83b8421b28ad2144da22b44a0625aca3a4` Update the home headline for booking, bots and automation
- `db757b662b9c506597afec7ef7c6f92ef2259eef` Move the process and FAQ onto the order page
- `92601a1d7e3347e79194cd70321aa360163af670` Rebuild the home around business and developer audiences
- `945943535b6e19476b858ddcfbe4c40a856877b4` Expect the FAQ on the order pages

`npm run typecheck` — 0 ошибок. `npm run check` — passed. `node --test scripts/order.test.mjs` — 2/2.

CLS главной на localhost: 0,006 при 1440 и 0,023 при 390. Горизонтального скролла нет.

### Оставлено на решение

В блоке «Кто я» на главной оставлен первый абзац и ссылка «Обо мне». Остальные три абзаца лежат в переводах и на главной не показываются.

---

## Этап 2. Шаблон кейса и фильтры каталога

Ветка от того же `23d04c1`: этап 1 к этому моменту не был влит. Каталог и кейсы с главной этапа 1 не пересекаются.

### Фильтры

Шесть чипов стека заменены на «Все», «Сайты», «Telegram», «Бэкенд и автоматизация». Соответствие лежит рядом с `WorkTag` в `src/lib/work-types.ts`. Значения enum не менялись. JavaScript и TypeScript сами по себе категорию не дают. Работа с несколькими тегами попадает в несколько категорий.

| Категория | `?tag=` | Теги |
| --- | --- | --- |
| Сайты | `sites` | Web |
| Telegram | `telegram` | Bots |
| Бэкенд и автоматизация | `backend` | Python, Infra |

| Кейс | Теги | Категории |
| --- | --- | --- |
| Пашот | TypeScript, Web | Сайты |
| Грань | TypeScript, Web | Сайты |
| Зерно | Web | Сайты |
| Смена | JavaScript, Bots, Web | Сайты, Telegram |
| Приёмная | TypeScript, Web, Bots | Сайты, Telegram |
| Pingo | JavaScript, Bots, Infra | Telegram, Бэкенд |
| AI Funnel | Python, Bots, Web | Сайты, Telegram, Бэкенд |
| crawlnet | Python, Bots, Infra | Telegram, Бэкенд |
| FleetKit | Python, TypeScript, Bots, Infra | Telegram, Бэкенд |
| ShipCrew | Python, TypeScript, Infra | Бэкенд |
| IP Check | Web, TypeScript, Infra | Сайты, Бэкенд |

Рядом с чипами строка «Найдено: N» (`aria-live="polite"`) и «Сбросить», пока фильтр включён. Неизвестное значение `?tag=` становится «Все». Чипы остаются кнопками.

`?tag=telegram` показывает шесть работ: Приёмная, Смена, Pingo, FleetKit, crawlnet, AI Funnel Ecosystem. «Сайты» — 7. «Бэкенд и автоматизация» — 6. «Сбросить» — 11.

### Кейс

Порядок: обложка и summary, роль, кнопка демо, дальше текст. Пашот ведёт на `/demo/pashot/`, кейсы со встроенным демо — на `#demo`. Остальные ссылки стоят после текста.

`src/components/mdx/Scenario.astro` рисует нумерованный список только если шагов ровно три. Сценарий заполнен для Пашота, Смены и FleetKit по реальному демо:

- Пашот: вкладки меню, фильтр 200 / 400 / «Другие цены», лайтбокс галереи.
- Смена: свободное окно, запись в расписании, пересчёт окон.
- FleetKit: «В очередь», «Добавить падающую задачу», «Вернуть в очередь».

У остальных восьми кейсов блока нет. Статус «в разработке» у Приёмной на месте. JSON-LD кейса по-прежнему CreativeWork и BreadcrumbList. Новых скринов Грани и Зерна нет.

### Коммиты

- `1092a128260db62d0435d744f981ad54cd25cede` Filter the work catalogue by four categories
- `5588f69c558f3266a8128dc2527ff561f2bb351a` Add a demo button and a three-step scenario to cases

`npm run typecheck` — 0 ошибок. `npm run check` — passed. `node --test scripts/order.test.mjs` — 2/2. Горизонтального скролла на 1440, 768 и 390 нет.

### Оставлено на решение

Встроенное демо FleetKit и Смены по-прежнему стоит внутри старого текста кейса, а не отдельным блоком между решениями и ссылками. Кнопка до задачи и сценарий после решений уже на месте. При вливании этапа 1 возможен конфликт в `ru.ts`, `en.ts` и `types.ts`: этап 1 правил `home`, этап 2 — `work` и `case`. На практике при сборке этапа 4 эти файлы слились автоматически.

---

## Этап 3. Кадр «Пашота», превью «Смены» и FleetKit, `/about/`

Ветка от `origin/redesign/1-structure`, потому что кадр и блок «Для разработчиков» живут на главной этапа 1. Каталог этапа 2 в эту ветку не входил.

### Что изменилось

- Кольцо обложек с первого экрана убрано. `hero-ring.ts` и `hero-fallback.ts` удалены. Пакет `three` остался: его использует игрушка в футере.
- Три кадра сняты Playwright с локального `/demo/pashot/`: меню с вкладками, фильтр 400 ₽, лайтбокс галереи. Файлы: `src/assets/screenshots/pashot-state-menu.webp`, `pashot-state-filter.webp`, `pashot-state-gallery.webp`. Постер «Меню» грузится сразу (`loading="eager"`, `fetchpriority="high"`), остальные два лениво. Исходный постер 27 КБ, в сборке `/_astro/pashot-state-menu.-uK9mYU0.webp` тоже 27 КБ.
- Вкладки: `role="tablist"`, стрелки, Home, End, `aria-selected`, видимый фокус. Смена кадра 280 мс, без автопроигрывания. Ссылки «Открыть кейс» (`/work/pashot/`) и «Открыть демо» (`/demo/pashot/`). Подложка кадра графитовая (`#2a2a2e`), палитра сайта не менялась.
- Раскрытие плоскости (CSS 3D + GSAP ScrollTrigger) только при `getPerfTier() === 'high'` и без «Меньше анимаций» и `prefers-reduced-motion`. Без pin и без добавочной прокрутки, только transform и opacity. На mid, low и без JS кадр сразу виден. На `portfolio:perf` и `portfolio:less-motion` кадр сразу становится готовым.
- «Смена» на главной: текст слева, телефон в CSS-рамке справа. Кнопка переключает «слот свободен» и «запись создана». «Попробовать запись» ведёт на `/work/smena/#demo`, как в `featured-work.ts`. На узком экране телефон под текстом. Это разметка по состояниям демо, не скрин приложения.
- FleetKit: четыре узла — очередь, воркер, повтор, Dead Letter. «Смоделировать сбой» ведёт маркер по ним, журнал в `aria-live="polite"`. На low и с «Меньше анимаций» сразу итог и весь журнал. Шаги из `fleetkit.ts`: задача в очереди, воркер забрал, повтор после ошибки, dead letter.
- `/about/` и `/en/about/`: надпись KETASONX. SplitText только если `perfAllows('splitChars')`, не уже 900 px и без урезанного движения. Буквы внутри `aria-hidden`, у слова целиком `aria-label="KETASONX"`. Обводка при наведении не меняет размер. На главную и в футер надпись не добавлялась.
- Один LiquidMetal после `window` `load`, только на высоком уровне, широком экране с мышью и без reduced-motion. Общая функция вынесена в `src/scripts/liquid-metal.ts`. `liquid-metal-404.ts` реэкспортирует её, 404 работает как раньше. Запасной вариант — текущий SVG-знак `BrandMark`, не буква K.

### Коммиты

- `1df8d6337a433ab21189b97a6c00bde23e5054e6` Replace the hero ring with a Pashot frame
- `ca96d020db9245b839624e6a11c85e847bfb19d4` Add a Smena phone preview and a FleetKit failure path
- `7e3a91dab7cf1aea5a134039c3e90651da1af9f9` Add the KETASONX word and a metal mark on about

`npm run typecheck` — 0 ошибок. `npm run check` — passed. Горизонтального скролла на 1440, 768 и 390 нет.

Три холодных прогона на localhost, ширина 390, ещё на ветке этапа 3: медиана LCP 92 мс, элемент — постер меню, CLS 0. Это локальный сервер, не полевые замеры.

### Оставлено на решение

Знак на «Обо мне» — тот же фирменный SVG, что на 404. Если нужна именно буква K, это отдельный рисунок.

---

## Этап 4. Проверка выпуска

Смотрел собранное дерево: этап 3 плюс этап 2. Отдельных коммитов с правками нет. Дефектов, которые нужно чинить в коде, не нашлось.

### Коммит

- `97cc5fac523b2d84cbefd4355775d31d7b4a05b8` Merge stage 2 catalogue into the stage 3 home for release QA

`npm run typecheck` — 0 ошибок. `npm run check` — passed, без кириллицы на `/en/` и без битых внутренних ссылок. `node --test scripts/order.test.mjs` — 2/2.

### Матрица

Страницы: `/`, `/en/`, `/work/`, `/order/`, `/work/pashot/`, `/work/smena/`, `/work/fleetkit/`, `/about/`, `/en/about/`. Ширины 360, 390, 768 и 1440. Темы светлая и тёмная. Для каждой клетки: нет горизонтального скролла, один H1, консоль без ошибок. Статус везде ок.

| Режим | Что проверено | Статус |
| --- | --- | --- |
| Клавиатура | Tab, Escape в ⌘K, стрелки и Space во вкладках «Пашота» | ок |
| Касание | ширина 390, `hasTouch` | ок |
| `prefers-reduced-motion: reduce` | кадр героя остаётся видимым | ок |
| «Меньше анимаций» | тумблер пишет флаг и не ломает страницу | ок |
| `?perf=high`, `mid`, `low` | на low кадр сразу с непрозрачностью 1 | ок |
| WebGL выключен | постер на главной и SVG-знак на `/about/` | ок |

Якоря `#contact`, `/order/#contact`, `/work/smena/#demo` и `/work/fleetkit/#demo` останавливаются у секции, верх около 88 px, под шапкой. Кнопка демо Пашота ведёт на `/demo/pashot/`.

Контакты без отправки: `https://t.me/ketasonx` и `mailto:bogdan@dubstepmolitva.ru`. Живые мессенджеры не открывались. В headless Chrome «Скопировать адрес» показала запасной текст «Не удалось скопировать адрес»: буфер обмена в этой сессии недоступен. Это запасной путь кнопки, код не менялся.

### SEO

На собранных публичных страницах один H1, canonical и hreflang `ru`, `en`, `x-default`.

| Страница | JSON-LD |
| --- | --- |
| `/`, `/en/` | WebSite, Person |
| `/order/`, `/en/order/` | Service ×4, FAQPage |
| кейс | CreativeWork, BreadcrumbList |

`noindex` только у 404, `/notes/` до публикации, `/system/` и статического `/demo/pashot/`. В sitemap есть обе `/order/`. `robots.txt`: `Allow: /`, `Disallow: /system/`, ссылка на sitemap.

Цены на `/order/` совпадают с `src/data/order.ts`: сайт от 30 000 ₽ / 2–4 недели, онлайн-запись от 50 000 ₽ / 2–4 недели, Telegram-бот от 25 000 ₽ / 1–3 недели, автоматизация от 20 000 ₽ / срок после оценки. Метки «вымышленный пример» и «тестовые данные» на месте. KETASONX только на `/about/` и `/en/about/`. В футере ketasonx.

Постер меню 27 КБ, лимит 250 КБ выдержан.

### Скорость

Три холодных прогона, ширина 390, localhost, ветка `redesign/4-qa`.

| Страница | Медиана LCP | CLS | Элемент LCP |
| --- | --- | --- | --- |
| `/` | 72 мс | 0 | постер меню «Пашота» |
| `/order/` | 48 мс | 0 | абзац |
| `/work/pashot/` | 48 мс | 0 | обложка кейса |

Это не полевые цифры. Сборку `origin/cursor/portfolio-hero-and-home` (`23d04c1`) на той же машине снять не удалось: общий кэш Vite ломает сборку старого коммита. Объём до LCP в этом профиле ненадёжен: `transferSize` на localhost почти пустой.

### `lastmod` и Timeweb

Локально в sitemap 34 тега `lastmod`. `src/pages/sitemap.xml.ts` берёт дату последним `git log` файла-источника и молча пропускает дату, если git ничего не вернул. В `docs/timeweb-hosting.md` про git и `lastmod` ничего нет. На Timeweb даты появятся, только если сборка идёт из клона с историей, не из загруженного `dist` и не из shallow clone. Логику sitemap не менял.

Пункт 5 чеклиста в `docs/timeweb-hosting.md` описывает старый `robots.txt` без `Disallow: /system/`. В исходнике запрет уже есть, вместе со ссылкой на sitemap.

---

## Что не закрыто

- Влить #6, #7 и #8. Ветка `redesign/4-qa` только складывает их для проверки и не заменяет те pull request.
- На Timeweb решить, откуда идёт сборка, если нужны даты в sitemap.
- Плашка cookie перекрывает низ первого экрана, пока её не закрыть. Это прежнее поведение.
- Сравнить LCP с главной до этапов на этой машине нельзя: старая сборка не поднялась.
- Буква K вместо текущего знака на `/about/` — отдельное решение, не делалось.
- В headless Chrome буфер обмена для «Скопировать адрес» не сработал. В обычном браузере это стоит проверить ещё раз.

## Как открыть

- Главная: `/` и `/en/`, вкладки «Меню», «Фильтр цены», «Галерея», `?perf=low` и «Меньше анимаций».
- Каталог: `/work/?tag=telegram` и `/en/work/?tag=telegram`, затем «Сайты», «Бэкенд и автоматизация», «Сбросить».
- Заказ: `/order/` и `/en/order/`, секции `#process`, `#faq`, `#contact`.
- Кейсы: `/work/pashot/`, `/work/smena/#demo`, `/work/fleetkit/#demo` и английские версии.
- Обо мне: `/about/` и `/en/about/`, светлая и тёмная тема.
