# Полный аудит соглашений DinoWiki

26 декабря 2026 · chore/code-conventions · `2880e8ec1f4844668bdfdc0b939ac066141e686a`. Состояние до Apply — индекс и отслеживаемые файлы чистые, только согласованный каталог change вне индекса. Отчёт фиксирует исходное состояние до исправлений. См. [сводку и согласованную очередь](summary.md) и [критерии A–E](design.md).

**Удалённая проверка успешна.** На предоставленном владельцем снимке GitHub Actions видны Quality #1, push 2880e8e, эта ветка, зелёный статус и 56 с. Детальные логи runner независимо не проверены. API вернул 404 для приватного репозитория, gh отсутствует. Это ограничение доступа. Локальные результаты ниже получены отдельно.

## A. Границы и метод

Исходный набор — `git ls-tree -r --name-only HEAD`, 197 путей. Верхние уровни не пересекаются. Apps 114, packages 4, scripts 4, docs 13, openspec 43, .github 1, .husky 2, корневые файлы 16. Контроль полноты приведён в приложении. Выводы относятся к этой версии. Внешние зависимости, кеши, локальный .env, сгенерированные типы и сборки не считаются авторскими исходниками.

- Все 54 TS/TSX проверены типами, ESLint и по фактическому графу. Для инфраструктуры дополнительно рассмотрены 10 MJS, команды, Git hooks, workflow, manifests и резолвинг. CSS проверен отдельно. Документация и история служат свидетельствами решений, примеры прошлых реализаций не оцениваются как текущий код.
- JSON проверен по назначению. Для снимка и локализации использованы загрузчик, Ajv, тесты, coverage и прямые запросы. Не переоценивалась палеонтологическая истинность первичных утверждений. SHA-256 снимка `5aa321c969080c25919401180a7bd5b67c9dcf07764079b7a16e7cc5105b61cd`. Публикация изображений проверена по локальному реестру, кредитам и вариантам, без скачивания оригиналов. Лицензии шрифтов присутствуют рядом с шестью WOFF2. Правовая экспертиза вне предмета аудита.
- Сопоставлены 22 раздела, уровни 56 ID, примеры и исключения. Норма — EN, перевод RU и архив решений служат для сверки. Групповая реконструкция ранних ADR сохранена. MUST и MUST NOT обязательны. Для SHOULD учитывались обоснования, MAY не требует внедрения. Существующий долг относительно стандарта не означает регрессию коммита 2880e8e.

## D. Воспроизведение

macOS, Bun 1.3.9, Node 26.14.0, Git archive указанного SHA, отдельный Git в копии, без исходных node_modules, .next и секретов. HUSKY=0, NEXT_TELEMETRY_DISABLED=1, WEB_PORT=3217, API_PORT=5217, WEB_ORIGIN=http://localhost:3217, NEXT_PUBLIC_API_URL=http://127.0.0.1:5217. Первую установку остановили права временного каталога Bun. В зачёт вошли два последовательных запуска вне этого ограничения. Кеши между командами не сбрасывались. Время wall в секундах по /usr/bin/time -p, первый и повторный запуски каждой команды.

| Команда | Первый | Повтор | Exit оба |
|---|---:|---:|---:|
| bun install --frozen-lockfile | 2.17 | 0.11 | 0 |
| bun run check:static | 10.20 | 6.18 | 0 |
| bun run check | 7.23 | 7.21 | 0 |
| bun run build | 3.79 | 1.62 | 0 |
| bun run lint | 2.91 | 2.40 | 0 |
| bun run format:check | 0.56 | 0.56 | 0 |
| bun run typecheck | 1.55 | 1.55 | 0 |
| bun run lint:styles | 0.16 | 0.15 | 0 |
| bun run lint:architecture | 1.50 | 1.50 | 0 |
| bun test | 0.81 | 0.81 | 0 |
| bun run --cwd apps/api localization:validate | 0.20 | 0.19 | 0 |
| bun run lint:imports | 2.42 | 2.37 | 1 |
| bun run format:target | 0.71 | 0.67 | 1 |

20 тестов в 3 файлах, 317 expect, Open Paleo 2026.12.19.2 без ошибок локализации. Два warning в web — button.tsx:1 и genus-imagery.test.ts:6. git diff HEAD пуст после baseline. В CI Ubuntu с Node 24, локально другая платформа. Без сравнимого ряда не делаем выводов об ускорении или целесообразности pre-push.

**Пилоты.** В отдельном клоне применены те же команды с заменой --check на --write и добавлением --fix --fix-type layout к сортировке. Каждая дважды от своего чистого состояния, затем две итерации «импорты → форматирование» от исходника. Сравнение diff через cmp идентично на втором проходе каждого режима. Форматирование 48 файлов (+324/−1006), импорты 40 (+162/−99), вместе 56 (+473/−1092). Числа архива 46/49 относились к другому составу. Проверены cn/cva, директивы use client и CSS. В app/[locale]/layout.tsx:5 globals.css перемещается перед routing, next-intl и next/navigation. Сохранение порядка трёх @import в globals.css не доказывает неизменность инициализации JS. Требуется отдельный контроль при миграции. Снимок и lock не форматировались.

**Git.** В изолированном Git выполнить sh .husky/commit-msg с файлом сообщения. fix: preserve zero прошёл за 0,42/0,24 с, fix(api): preserve zero за 0,23/0,23 с, update files отклонён за 0,23/0,23 с. Проверен английский смысл последнего коммита. scripts/check-commits.sh использует диапазон либо merge-base с main, а при недоступности базы проверяет только HEAD. Это ограничение полноты первого push. Временный pre-commit через sh .husky/pre-commit с staged `export const probe=1` в конце contracts и комментарием вне индекса в начале сохранил разделение и отформатировал константу (повторная серия 1,58 и 1,06 с). При смежном комментарии восстановление конфликтовало, hook отказал за 1,28/1,17 с, хеши файла и индекса до и после совпали. Запрещённый enum отклонён за 1,10/1,09 с, хеши также совпали. Потери данных не обнаружено.

**Граф и типы.** Положительный и отрицательный наборы 12 и 35 модулей, проект 88 узлов. Сравнение source из depcruise -c dependency-cruiser.config.mjs -T json apps/web apps/api packages/contracts со списком Git показало 54/54 TS/TSX. Нет обнаруженных runtime-циклов или импортов соседнего приложения. Временная ошибка `const isolatedProbe: number = "bad"` в contracts:168 вызвала TS2322 в локальном typecheck и общем. projectService видит contracts. В отдельной копии замена node:test на bun:test после next typegen оставила только TS2307 в genus-imagery.test.ts:3. Нельзя распространять типы Bun на браузер ради теста.

По отдельности запускался tsc --noEmit -p WORKSPACE --FLAG true (allowJs false). В web noUncheckedIndexedAccess 15, exactOptionalPropertyTypes 2, noImplicitReturns 2. В API exactOptionalPropertyTypes 1. В contracts 0. Для всех трёх прошли allowJs false, noImplicitOverride, noFallthroughCasesInSwitch, verbatimModuleSyntax, forceConsistentCasingInFileNames, noUncheckedSideEffectImports. Включение всех флагов вместе остаётся задачей внедрения. Координаты в приложении.

**ESLint.** Через ESLint overrideConfig поверх действующего flat config на apps и packages проверен профиль ADR-553–557. Результаты по местам в приложении. Интерфейсы 9, лишние условия 8, ?? 1, non-null 10, unsafe assignment/member/argument/call/return/type-assertion суммарно 25, отдельно unnecessary-type-assertion 1. Для strict-boolean-expressions по умолчанию 34, при allowNullableString true — 16, дополнительно allowNullableNumber true — 15. Предыдущие 35/19 не воспроизведены, точные опции эксперимента в плане не сохранены. Не подгонять профиль под числа. ignoreVoid false показал 4 вместо 1. require-await 1, вложенные тернарные 6. Проверки лишних параметров типов, ограничений и аргументов типов, switch-exhaustiveness, misused-promises, only-throw-error, prefer-promise-reject-errors, use-unknown-in-catch-callback-variable, jsx-key, jsx-no-duplicate-props, function-component-definition, no-array-index-key, jsx-no-useless-fragment и no-danger новых сигналов не дали.

## B. Реестр подтверждённых нарушений

Единица учёта — общая причина с одним способом устранения. Все строки ниже подтверждены на SHA в шапке, уверенность высокая для указанного факта. Влияние описывает риск, если не приведено наблюдение. Приоритеты из design.md. Коды этапов раскрыты в сводке. A = apps/api/paleo, W = apps/web/src, L = W/app/[locale], C = L/(public)/catalog, G = C/[genus], U = W/components/ui, S = W/components/app-shell/shell.tsx. Расширение компонентов .tsx. Координаты нескольких мест одной причины приведены полностью либо через приложение.

| ID | Приоритет · правило | Место | Факт и влияние | Исправление и проверка | Этап |
|---|---|---|---|---|---|
| A1 | P2 · 03.01 | apps/api/package.json:20, package.json:29, A/load.ts:1–3, catalog.ts:10, public.ts:9, localization.ts:1, localization.test.ts:2 | API получает @open-paleo/types из корня, включая runtime-импорты schema.json и package.json. Установка одного потребителя не декларирует зависимость | Указать совместимую версию в API, сверить lock, загрузку схемы и локализацию в изоляции | T |
| A2 | P2 · 04.01, 04.03 | C/page.tsx:10, C/catalog.tsx:42, G/page.tsx:8, G/record.tsx:52, G/genus-figure.tsx:5–6, W/lib/genus-imagery.ts:31 | Владельцы каталога и рода находятся в маршрутах. Род использует внутренние модули каталога. Публичных входов пока нет, поэтому зелёные fixtures не защищают разделение | Выделить входы, общие TaxonName и GenusImage по смыслу, оставить композицию маршрутам. Проверить реальные рёбра, SSR и build | F |
| A3 | P3 · 06.01 | A/localization.ts:16,21, W/lib/genus-imagery.ts:31, W/lib/paleo-queries.ts:7, U/button.tsx:64, L/preferences.tsx:6 | Внешние потребители Translation и реестра только тестовые. translationStatuses, paleoKeys, buttonVariants и Preferences не имеют импортёров вне модуля. Лишняя поверхность API | Закрыть внутренние имена, проверять публикацию через потребляемый интерфейс. Проверить поиск ссылок и сборку генератора до удаления | F |
| A4 | P3 · 06.01 | U/button.tsx:1 | React используется только в ComponentProps. Действующий warning | Перейти на import type, повторить lint и build | T |
| A5 | P3 · 06.02 SHOULD | 40 блоков в приложении I | Пилот обнаружил несогласованный порядок, затрудняющий автоматическую сортировку. Побочные эффекты требуют отдельной проверки | Отдельный коммит сортировки с проверкой directives, CSS и повторного diff | M |
| T1 | P2 · 07.02 | 9 мест consistent-type-definitions в приложении | Объектные алиасы Field, Catalog, Translation, CoverageField, Issue, CatalogParams, Reveal, Entry, GenusImageryEntry расходятся с interface-first | Применить интерфейсы, сохранить производные типы и проверить tsc всех workspace | T |
| T2 | P2 · 07.05 | A/catalog.ts:281–288 | Object.entries по объединению секций даёт any на description и dispute. Ошибку поля не обнаружит tsc | Типизированный обход общих полей или разбор по секциям. Проверить unsafe и неизменность coverage | T |
| T3 | P2 · 07.05 | W/i18n/request.ts:13–16 | Вычисляемые импорты JSON теряют тип default перед spread | Явная карта загрузчиков EN/RU с проверкой формы, сохранить dev-ограничение. Проверить сообщения и production chunks | T |
| T4 | P2 · 07.05 | C/catalog.tsx:74,97 | Чтение поля у history.state типа any происходит до проверки строки. Вторая проверка повторяет доступ | Сузить state как unknown в одном месте, проверить null, чужое состояние, Back и Forward | R |
| T5 | P2 · 07.05 | A/localization.ts:48–59, A/source-hash.ts:14–15 | Предикаты обещают структурный Translation или string, но отвергают пустой text, дополнительные ключи или строку неправильного формата. Отрицательная ветка не доказывает отсутствие заявленного типа | Развести структурное сужение и проверку значения либо возвращать разобранный результат. Пример для теста — строка abc остаётся строкой при false | P |
| T6 | P3 · 08.02 SHOULD | A/routes.ts:63, load.ts:21,50,52, source-hash.ts:15, C/params.ts:6, S:55, W/lib/genus-imagery.test.ts:29 | Регулярные выражения без именованных констант, сложный date-time без узкого набора тестов | Назвать по назначению рядом с владельцем. Проверить дату, хеш, префикс локали, цифры и повтор параметров | T |
| T7 | P3 · 07.05 | S:226 | Приведение aria-current к тем же литералам, подтверждено no-unnecessary-type-assertion | Контекстно типизировать атрибуты. Проверить page, location и отсутствие атрибута | R |
| D1 | P1 · 07.05, 12.01, цель 13.02 | W/lib/paleo-api.ts:58,88,96,99,106,113 | getJson<T> присваивает произвольному успешному JSON тип вызывающего кода. 200 с {} попал в Query как список. Обращение к items.length небезопасно | Связать результат с проверкой ответа до кеша. Некорректный успех должен давать PaleoContractError без retry, 404 с плохим телом сохранять | H |
| D2 | P2 · 03.01, 14.02 | apps/api/index.ts:11–12, A/routes.ts:217–231, packages/contracts/index.ts:1–167 | Health, clades и stratigraphy не имеют общих моделей. Для двух секций res.json(entity) отдаёт локализованную сущность целиком. Новые поля источника могут изменить JSON без ревью. Текущая утечка не установлена | Зафиксировать совместимые публичные поля и параметры, явные DTO и независимые проверки сырого JSON, сверить README | K → P |
| D3 | P2 · 07.03 | G/record.tsx:27,36,84,93, packages/contracts/index.ts:117–122 | year имеет тип number или null. filter(Boolean) удаляет 0, some(Boolean) может отбросить всю запись. Потеря воспроизводится на синтетическом значении, реальный год 0 не утверждается | Разделить пустые строки и отсутствие числа. Проверить 0, null, пустую цитату и DOI | R |
| R1 | P1 · 10.02, dinosaur-catalog «Уточнение запроса» | C/catalog.tsx:102–112,167–171 | Capture обработчик любой ссылки отменяет таймер даже при открытии другой вкладки. После ⌘‑клика Tyranno остался в поле при 24 старых карточках и пустом URL-запросе | Отменять только при реальном уходе. E2E для модификаторов, предотвращённой навигации и обычного ухода до 300 мс | B |
| R2 | P2 · 02.02, 12.02 | L/(public)/page.tsx:13, L/dino-preview.tsx:25–30,62–66, W/i18n/messages/{en,ru}.json:5,10, README.md:42, apps/web/README.md:13 | Запрошен Therizinosaurus, загрузка и 404 называют Tyrannosaurus. При refresh наблюдались разные роды одновременно | Параметризовать сообщения действительным ключом и синхронизировать README. Проверить медленный ответ и 404 в EN/RU | B |
| R3 | P2 · 09.01 | Список компонентов B ниже | Собственные props и проекции записаны прямо в параметрах, нет приватных ComponentNameProps | Именовать по владельцам, интерфейсы для объектов, type для проекций. Проверить ref, slots и tsc | R |
| R4 | P2 · 09.03 | C/catalog.tsx:191,205,335, S:185,208,272 | pageLink, pageArrow, nav и settings возвращают JSX, сложные строки карточки и навигации внутри map | Компоненты уровня модуля. Проверить ключи, порядок DOM, href, клавиатуру и сохранение фокуса | R |
| R5 | P3 · 09.05 | 6 мест no-nested-ternary в приложении | Вложенные решения смешивают состояния выдачи, размеры, имя, валидацию и выбор фокуса | Именованные решения и ранние возвраты. Проверить каждую ветку и обе ширины | R |
| R6 | P2 · 10.01 SHOULD | C/catalog.tsx:64–70 | Копия результата Query в state и setPrevious при рендере. Сохранение старой выдачи требуется, дополнительный рендер не обоснован | Отделить последнюю успешную пару данных и параметров от рендера. Проверить stale + error, переходы и число рендеров | R |
| C1 | P2 · 15.01, 04.02 | W/app/globals.css:387–450,452–590, U/image-lightbox.tsx:37 | Стили Shell и каталога глобальны, .image-lightbox .genus-image связывает общий контейнер с предметным потомком | Локализовать правила по владельцам, передавать ограничения через слот. Сравнить каскад, обе темы и геометрию увеличения | S |
| C2 | P2 · 15.02, 15.03 | C/search-field.tsx:5–8,15 | className после spread безусловно заменяет класс вызывающего кода | Объединить через cn. Проверить внешний класс вместе с catalog-search-input, ref и событиями | S |
| X1 | P1 · 16.01, 16.02 | S:289–295 | aria-label Language или Язык вытесняет видимое English или Русский, axe label-content-name-mismatch на desktop и в панели. Голосовое управление по видимой подписи ненадёжно | Включить видимую локаль в доступное имя. Проверить вычисленное имя, axe и клавиатуру в обеих локалях | B |
| X2 | P2 · 16.01, 11.01 | L/layout.tsx:67, C/page.tsx:34, G/page.tsx:36, L/(public)/page.tsx:27 | На главной, каталоге и записи одинаковый document.title DinoWiki. Нельзя различить назначение открытых вкладок по заголовку | Локализовать metadata маршрутов, включить род без дополнительного запроса. Проверить прямой вход, переход и историю | B |
| Q1 | P2 · 07.05, 18.03 | A/routes.test.ts:59–65, W/lib/genus-imagery.test.ts:7,18,20 | as T после проверки статуса и unchecked JSON.parse обходят проверку структуры. Отдельные expectPublic полезны, но не гарантируют форму | Проверять unknown независимо до типизированного доступа, включить отрицательные JSON-примеры | G |
| Q2 | P2 · 07.05 | 10 мест no-non-null-assertion в приложении | Тесты обращаются к необязательным записям через !. Ошибка фикстуры проявится на последующем чтении | Проверки наличия с диагностикой перед использованием. Повторить с отсутствующей записью | G |
| Q3 | P2 · 18.03 | A/routes.test.ts:282–305, A/localization.test.ts:8,297,322 | Синтетическая комбинация интервалов зависит от первой записи реального Aardonyx. Проверки фикстур и текущей публикации смешаны | Разделить детерминированные satisfies-фикстуры и интеграционный тест снимка. Добавить независимый ноль и односторонние интервалы | G |
| Q4 | P3 · 08.03, 19.02 | W/lib/genus-imagery.test.ts:3,6 | Регистрация node:test возвращает необработанный Promise, предупреждение воспроизводится. Сам тест Bun выполнил, падение не наблюдалось | После изоляции типов перейти на bun:test, проверить обнаружение намеренно падающего теста и отсутствие warning | G |

### B. Координаты R3

Собственные объекты и пересечения — L/app-shell.tsx:8, L/dino-preview.tsx:11, L/preferences.tsx:6, L/(public)/page.tsx:15, W/app/providers.tsx:8, S:42,67, C/catalog.tsx:42, C/genus-image.tsx:7, C/loading-results.tsx:6,40, C/page.tsx:14, C/search-field.tsx:5, C/taxon-name.tsx:1, G/genus-figure.tsx:8, G/record.tsx:21,52, U/button.tsx:41, U/dialog.tsx:10, U/image-lightbox.tsx:14, U/separator.tsx:2, U/skeleton.tsx:2. Проекции — G/page.tsx:13, U/input.tsx:3, U/label.tsx:3, U/tooltip.tsx:8. Сгенерированные framework PageProps/LayoutProps самих маршрутов учитываются отдельно, не требуют копирования.

## Матрица условий A

Номер строки относится к обеим редакциям docs/{en,ru}/code-conventions.md. Методы и ограничения приведены в D, C и приложениях. Положительное наблюдение относится только к указанному охвату.

| Правило | Строка | Результат проверки |
|---|---:|---|
| 01.01 MUST | 10 | EN определяет смысл, RU совпадает по ID, силе и блокам кода. Проверены инструкции обоих уровней, тесты и принятый UI включены. |
| 01.02 MUST | 12 | Обязательность и допустимые исключения разделены. Цели и пилоты ниже не повышены до действующих ошибок CI. |
| 02.01 SHOULD | 17 | Ревью ответственности, KISS, повторения и зависимостей. A3 и R4. Для cn есть интеграция с components.json, для Radix — общий составной API. Отдельная прослойка управления состоянием не нужна. |
| 02.02 MUST | 19 | Сравнение со specs и браузером выявило R2. Данные не редактировались. Предыдущий коммит ограничивал форматирование новыми настройками, будущие переносы и механика разделены. |
| 03.01 MUST | 24 | Приложения используют имя пакета, contracts с types [] и ESNext не зависит от приложений. A1 и D2. JS обслуживает только инструменты. |
| 03.02 MUST NOT | 26 | Граф без импорта соседних приложений. Чтение снимка через URL в тесте изображений — интеграционная проверка публикации, без импорта кода. Зафиксировать назначение при G. |
| 04.01 MUST | 31 | Распределение app, catalog, genus и shared пока неполно, A2. ThemeToggle локален, выделение отдельной feature необязательно. |
| 04.02 MUST NOT | 33 | Нет прямых межfeature-рёбер или общего изменяемого store между ними, но каталог и род пока вместе. C1. После F повторить проверку типов, реэкспортов и стилей. |
| 04.03 MUST | 35 | A2. UI в components/ui, инфраструктура в lib. Провайдеры собраны в app. Входы ещё предстоит создать, не добавлять пустые server/client. |
| 05.01 SHOULD | 48 | Kebab-case с маршрутными и инструментальными исключениями, PascalCase и camelCase прослежены по дереву. Проблема имени props в R3. I/T-префиксов у моделей нет. |
| 05.02 MUST | 50 | API-тесты рядом с исходниками. Глобального реестра типов и параллельных каталогов helpers нет. Владение реестром иллюстраций пересмотреть с A2. |
| 06.01 MUST | 55 | A3, A4. Именованные экспорты и type-only проверены, экспортов звёздочкой нет. Default привязан к инструментам и маршрутам. У оболочки Radix есть единая точка композиции. |
| 06.02 SHOULD | 57 | A5. Built-ins, внешние, workspace, alias и relative проверены пилотом. Runtime-циклов нет. Динамические словари инициализируются после hasLocale. Риск перестановки CSS описан в D. |
| 07.01 MUST | 70 | Самостоятельный и общий typecheck проверены намеренной ошибкой. Нет общей базы, строгие флаги — этап T. Отложенные флаги и references не требуются. ESLint остаётся владельцем unused. |
| 07.02 MUST | 72 | T1, R3. Маппинги EntityBySection, DeepReadonly и ReturnType представляют производные типы. Не заменять на пустые интерфейсы. |
| 07.03 MUST | 74 | D3. toGenusDetail сохраняет null и ноль, summary учитывает только полные интервалы. Опциональное свойство metadata требует пропуска ключа при exactOptional. Цепочки C:370 разбирать вместе с контрактом. |
| 07.04 SHOULD | 76 | Локальные мутации Map и Set в prepareLanguage и summarizePeriod принадлежат расчётам. Для изменяемых переводов создаётся копия, freezeSnapshot ограничен источником. Глобального freeze нет. |
| 07.05 MUST | 78 | T2–T5, T7, D1, Q1, Q2. Нет обнаруженных ts-ignore, ts-nocheck, двойных приведений через unknown. Исключение freezeSnapshot ниже. |
| 07.06 SHOULD | 80 | Enum запрещён проверками. Открытые словари корректно допускают новые группы. Списки языков и кодов дублируются, цель K. satisfies в routing проверяет членство без доказательства полноты. |
| 08.01 SHOULD | 92 | Имена действий и guard clauses прослеживаются в API. Кандидаты на именованные параметры — C/catalog.tsx:137–141 (replace плюс reason), S:185,272 (topbar). Встроенные флаги не признаны самостоятельным дефектом сценария. noImplicitReturns см. D. |
| 08.02 SHOULD | 94 | T6. getJson и тестовый json потеряли связь T с входом, D1 и Q1. Обобщение uniqueEntries действительно связывает вход и результат. Перегрузка getEntity сохраняет зависимость от ключа. |
| 08.03 MUST | 96 | Q4. Загрузка ограниченного списка файлов через Promise.all с отдельным catch, ошибки HTTP обрабатывает один handler. Различать reject и результат Query с error. Отдельная проверка очистки ниже. |
| 09.01 MUST | 109 | R3. Компоненты именованные, без React.FC и мутации props. Проверены JSX в 29 TSX. |
| 09.02 SHOULD | 111 | R4. Размеры Catalog и Shell указали на смешение ответственности. Число строк само по себе не считалось нарушением. Связанные Radix-примитивы могут сосуществовать. |
| 09.03 MUST NOT | 113 | R4. Ключи genus, work.id, source.id и icon. Индекс у статических skeleton допустим. t.rich и JSX caption допустимы. JSX IIFE не выявлены. |
| 09.04 SHOULD | 115 | Нативные disabled, open, readOnly независимы. У Button вариант и размер через CVA. Слоты и события передаются по смыслу. preview у AppShell — отдельный режим для ревью при R. |
| 09.05 MUST | 117 | R5. Тернарное условие длины возвращает JSX, не выводит 0. Прямого вывода числа вместо ветки через length && не подтверждено. |
| 10.01 SHOULD | 136 | R6. URL и draft различаются обоснованно. Refs для IME, таймера и позиции. Map позиций требует длительного профилирования. Глобальный менеджер не применяется. |
| 10.02 MUST | 138 | R1. Очистка scroll, popstate, кадров, таймеров и ResizeObserver есть. Нет доказанной мутации кеша. Синхронизацию истории выделить независимо от длины. Повторный запуск темы требует проверки размонтирования. |
| 11.01 MUST | 143 | Layout и page серверные, Providers клиентский со слотом children. Цепочки ниже. X2 учитывается по доступности, не как запрет на серверные metadata. |
| 11.02 SHOULD | 145 | Suspense вокруг Results и Preview, статические fallback, тема после hydration. suppressHydrationWarning на html соответствует установке класса next-themes. Выгоду lazy loading не измеряли. |
| 12.01 MUST | 150 | Ключи и изоляция подтверждены, D1 касается доверия к форме данных. gcTime в браузере час, staleTime 15 мин. SSR создаёт новый клиент. |
| 12.02 MUST | 152 | Разделены pending, пусто, нет страницы и ошибка. R2. Stale-ошибка каталога проверена, у рода при наличии data есть риск скрытого сбоя обновления. |
| 13.01 MUST | 157 | Цель K. В contracts публичные типы без Zod, language повторяется в A/routes.ts:21, W/i18n/routing.ts:5, error.code в W/lib/paleo-api.ts:50–52. Локальные JSON Schema сохраняются. |
| 13.02 MUST | 159 | D1. Некорректное тело HTTP-ошибки сохраняет статус. Проверка успеха до Query, цена SSR и tree shaking схем ожидают K/H. Повторный разбор в render не нужен. |
| 14.01 MUST | 174 | Строгий positiveInteger перед Number, строки отделены от массивов, UI имеет собственную нормализацию. Совместимость словарей сохранена. См. D по optional metadata. |
| 14.02 MUST | 176 | D2. Проекции списка и рода явные, снимок Ajv и fallback отдельно проверены. Утечка приватных ключей на проверенных ответах не наблюдалась. |
| 15.01 SHOULD | 181 | C1. Проверены globals, специфичность, @apply и объяснение !important для Radix. CSS Modules ещё нет. |
| 15.02 SHOULD | 183 | C2. Существуют статические классы, cn, CVA, токены и переменные радиуса reveal. Белая подложка изображений требует отдельного визуального решения. |
| 15.03 MUST | 185 | Dev-стенд проверен в обеих локалях. Button пропускает ref и события через spread, asChild на ссылках. C2. Алиасы соответствуют текущему пути utils, hooks пока не используется. |
| 15.04 SHOULD | 187 | Grid, safe areas, dvh, переносы, шрифты, 1024 CSS и JS согласованы. Логические направления и физический экран проверить при S. |
| 16.01 MUST | 199 | X1, X2. Измерения приведены ниже. Полная сертификация WCAG не заявляется. Сложные визуализации пока вне реализованной функциональности. |
| 16.02 MUST | 201 | X1. Видимый skip, фокус, label, модальные поверхности, роли status/alert проверены. Нет положительного tabIndex. Реальные объявления остаются долгом. |
| 17.01 SHOULD | 206 | Токены 0/80/120/180/240/320, специальные времена панели и reveal сохранены. CSS и View Transition API, без добавления GSAP. Нет постоянного will-change. |
| 17.02 MUST | 208 | Повтор, reduced motion и отключение эффектов проверены раздельно. Завершение reveal при размонтировании и мерцание остаются открытыми. |
| 17.03 SHOULD | 210 | React Compiler включён. Вручную введённой виртуализации и кэширующих React-хуков не обнаружено. Стоимость повторного SSR-запроса оценивать отдельно от его количества. |
| 18.01 MUST | 215 | Три файла тестов, сценарии ниже. Нет постоянных RTL и E2E. Автоматизация после изоляции bun:test, доля покрытия не используется. |
| 18.02 SHOULD | 217 | Имена тестов английские, результаты проверяются по смыслу. Большие тесты A/routes.test.ts:85,444 охватывают несколько аспектов. Делить при G, сохранив независимые проверки. |
| 18.03 MUST | 219 | Q1–Q3. Тестовые серверы локальные, закрываются. Spy и временная директория восстанавливаются. Сетевых запросов наружу и произвольных пауз в тестах не найдено. |
| 19.01 MUST | 233 | Команды из корня измерены. CI покрывает сообщения, lock, check, build и OpenSpec. Сравнение tracked diff чистое. |
| 19.02 MUST | 235 | Два текущих предупреждения. Root MJS и scripts под JS-профилем, eqeqeq с null. Строгие пилоты не активированы. Новые собственные правила не предлагались. |
| 19.03 SHOULD | 237 | Отдельные отчёты, 80 и цель 100, Stylelint и исключения проверены. Форматирование не запускалось на оригинале. |
| 19.04 MUST | 239 | Проверены конфигурация, успешные fixtures и реальные узлы. Семантические пути, CSS и словари рассмотрены вручную. Граф возможных будущих features остаётся целью. |
| 20.01 MUST | 244 | Проверены сообщения и частичный staging, включая конфликт восстановления. Нет pre-push. Язык сообщения оценивается вручную. |
| 21.01 MUST | 255 | Существующий долг остаётся открытым. Условия пересмотра перечислены ниже. Проверки не ослаблялись, дефекты не исправлялись. |
| 22.01 MUST | 260 | Согласование Apply получено, исходный SHA сохранён, локальные и удалённые результаты разделены. Решение владельца по очереди зафиксировано в разделе E. |

## Приложение I. Проверяемые координаты

В каждой строке приведены исходные номера. Сообщения могут совпадать по строке. I — lint:imports, F — format:target (диагностика файла целиком, не отдельное нарушение), B — strict-boolean-expressions по умолчанию. Прочие ключи совпадают с именами флагов и правил.

| Путь | Сигналы |
|---|---|
| `apps/api/config.ts` | B 9 · F |
| `apps/api/index.ts` | I 1 |
| `apps/api/paleo/catalog.ts` | consistent-type-definitions 24,31 · B 105,153,234,236 · no-unsafe-argument 284,288 · no-unsafe-member-access 284,288 · F · I 1 |
| `apps/api/paleo/check.ts` | B 6 · F |
| `apps/api/paleo/load.ts` | B 74 · F · I 1 |
| `apps/api/paleo/localization.test.ts` | no-non-null-assertion 151,152,215,216,300,301,302,347,348 · B 356 · F · I 1 |
| `apps/api/paleo/localization.ts` | consistent-type-definitions 21,37,38 · F · I 1 |
| `apps/api/paleo/public.ts` | B 74 · F · I 1 |
| `apps/api/paleo/routes.test.ts` | B 26 · no-unnecessary-condition 56,359,360,361,361 · no-unsafe-type-assertion 65 · no-non-null-assertion 284 · no-unsafe-assignment 369,370,378,379,380,410,422 · F · I 1 |
| `apps/api/paleo/routes.ts` | exactOptionalPropertyTypes 129 · F · I 1 |
| `apps/api/paleo/snapshot.ts` | no-unsafe-type-assertion 10 |
| `apps/api/paleo/source-hash.ts` | F  |
| `apps/web/src/app/[locale]/(public)/catalog/[genus]/genus-figure.tsx` | B 33 · noUncheckedIndexedAccess 49 · I 1 |
| `apps/web/src/app/[locale]/(public)/catalog/[genus]/page.tsx` | require-await 36 · F · I 1 |
| `apps/web/src/app/[locale]/(public)/catalog/[genus]/record.tsx` | B 16,24,38,41,43 · prefer-nullish-coalescing 43 · no-floating-promises 73 · noImplicitReturns 15 · F · I 3 |
| `apps/web/src/app/[locale]/(public)/catalog/catalog.tsx` | no-unsafe-member-access 74,97 · no-floating-promises 323 · no-nested-ternary 332 · no-unnecessary-condition 370,370 · F · I 3 |
| `apps/web/src/app/[locale]/(public)/catalog/genus-image.tsx` | no-nested-ternary 40 · B 55 · noUncheckedIndexedAccess 35,48 · F · I 3 |
| `apps/web/src/app/[locale]/(public)/catalog/loading-results.tsx` | F  · I 1 |
| `apps/web/src/app/[locale]/(public)/catalog/page.tsx` | F  · I 1 |
| `apps/web/src/app/[locale]/(public)/catalog/params.ts` | consistent-type-definitions 2 · noUncheckedIndexedAccess 6,8 · F |
| `apps/web/src/app/[locale]/(public)/catalog/search-field.tsx` | B 16 · F · I 1 |
| `apps/web/src/app/[locale]/(public)/catalog/taxon-name.tsx` | B 15,24 · no-nested-ternary 24 |
| `apps/web/src/app/[locale]/(public)/layout.tsx` | F  |
| `apps/web/src/app/[locale]/(public)/page.tsx` | I 1 |
| `apps/web/src/app/[locale]/app-shell.tsx` | exactOptionalPropertyTypes 47 · I 1 |
| `apps/web/src/app/[locale]/dev/design-system/controls.tsx` | no-nested-ternary 51 · F · I 2 |
| `apps/web/src/app/[locale]/dev/design-system/loading-demo.tsx` | react/no-unstable-nested-components 52 · F · I 3 |
| `apps/web/src/app/[locale]/dev/design-system/page.tsx` | react/no-unstable-nested-components 66 · F · I 1 |
| `apps/web/src/app/[locale]/dino-preview.tsx` | no-floating-promises 73 · F · I 3 |
| `apps/web/src/app/[locale]/layout.tsx` | F  · I 1 |
| `apps/web/src/app/[locale]/preferences.tsx` | F  · I 1 |
| `apps/web/src/app/[locale]/theme-toggle.tsx` | consistent-type-definitions 40 · no-unnecessary-condition 64 · B 64 · F · I 3 |
| `apps/web/src/app/globals.css` | F  |
| `apps/web/src/app/providers.tsx` | F  · I 3 |
| `apps/web/src/components/app-shell/shell.tsx` | consistent-type-definitions 40 · B 129,131,173,211,213,225,226,242,252 · no-unnecessary-type-assertion 226 · no-nested-ternary 242,384 · jsx-a11y/click-events-have-key-events 330 · jsx-a11y/no-static-element-interactions 330 · F · I 3 |
| `apps/web/src/components/ui/button.tsx` | consistent-type-imports 1 · F · I 1 |
| `apps/web/src/components/ui/dialog.tsx` | F  · I 2 |
| `apps/web/src/components/ui/image-lightbox.tsx` | F  · I 3 |
| `apps/web/src/components/ui/input.tsx` | F  · I 1 |
| `apps/web/src/components/ui/label.tsx` | jsx-a11y/label-has-associated-control 4 · I 1 |
| `apps/web/src/components/ui/skeleton.tsx` | F  |
| `apps/web/src/components/ui/tooltip.tsx` | F  · I 2 |
| `apps/web/src/i18n/navigation.ts` | I 1 |
| `apps/web/src/i18n/request.ts` | no-unsafe-assignment 13,16 · no-unsafe-member-access 14,16 · I 1 |
| `apps/web/src/i18n/routing.ts` | I 1 |
| `apps/web/src/lib/genus-imagery.test.ts` | no-floating-promises 6 · no-unsafe-assignment 7 · no-unsafe-argument 18 · no-unsafe-member-access 18,20 · B 20 · no-unsafe-call 20 · noUncheckedIndexedAccess 26,28,29,30,30,33 · F · I 1 |
| `apps/web/src/lib/genus-imagery.ts` | consistent-type-definitions 19 · noUncheckedIndexedAccess 163,169,170,171 · F |
| `apps/web/src/lib/paleo-api.ts` | B 36,39,64 · no-unsafe-return 88 · exactOptionalPropertyTypes 76 · noImplicitReturns 35 · F |
| `apps/web/src/lib/paleo-queries.ts` | F  · I 1 |
| `apps/web/src/lib/query-client.ts` | F  · I 1 |
| `apps/web/src/proxy.ts` | F  · I 1 |
| `dependency-cruiser.config.mjs` | F  |
| `eslint.config.mjs` | F  |
| `lint-staged.config.mjs` | F  |
| `scripts/architecture-fixtures.mjs` | F  |
| `scripts/architecture-rules.mjs` | F  |
| `scripts/architecture.mjs` | F  |
| `stylelint.config.mjs` | F  |

Всего I 40 и F 48 файлов.

## C. Исходное поведение и покрытие

Нумерация с единицы по порядку заголовков Scenario в каждом spec на проверенном SHA. Итого 101 сценарий. **Авто** — существующие тесты или команды репозитория. **Проба** — одноразовая проверка Apply, пока нет постоянной защиты. **Ревью** — проверено чтением кода, не заменяет выполнение. Диапазон с несколькими методами не означает полной автоматизации каждой ветки.

### paleo-api · 11

- 1–2. Авто A/routes.test.ts:85,197,318. Без lang возвращается английская версия. GET /api/paleo/genera/Aardonyx в EN и RU — 200 с одинаковым ключом, classification и species, разными displayName. Обработчик A/routes.ts:198 → public.ts:89 → GenusDetail → W/lib/paleo-api.ts:98 → paleoQueries.genus → Preview и GenusRecord.
- 3–4. Авто :151,197. trim, NFC и lowercase перед фильтрацией по двум именам, затем slice, total сохраняется за пределами списка. GET /api/paleo/genera — 1436 родов, 24 на странице. A/routes.ts:158 → ListGeneraResponse → listGenera → Catalog. Нормализация каждого имени при каждом q в :184–187 требует измерения перед индексированием.
- 5–6. Авто :226,282. Дополнительная проба toGenusSummary с периодами {from_ma:1,to_ma:0} и {from_ma:4} дала 1–0 Ma, datedSpeciesCount=1. В detail обе границы отображаются в DTO независимо, неизвестное остаётся null. Для постоянной защиты нужен синтетический тест Q3.
- 7–8. Авто :350. /vocabulary и /metadata в EN/RU — 200. VocabularyResponse сохраняет открытые группы, включая treeNodes и regions, метаданные содержат источник, версию, лицензию, языки. A/routes.ts:123,149 → getMetadata/getVocabulary → фабрики Query без найденного вызова из текущего UI. /api/health — 200 JSON со status. /clades/Abelisauridae и /stratigraphy/Aguja — 200 в обеих локалях, без web-клиента. См. D2. Проверить allowlist для новых полей без потери совместимых расширений.
- 9–11. Авто :391,427. Пробы page=+2 (плюс декодируется в пробел), 1e2, повтор page и lang=de — 400 bad_request. Неизвестный род — 404 not_found. Синтетическая ошибка — 500 internal_error без stack, spy восстанавливается. Тестовый expectPublic рекурсивно проверяет шесть ключей, вызывается для detail, vocabulary и metadata. Пробелы — список, обе дополнительные секции, health и произвольное новое приватное поле.

### scientific-localization · 6

1–4. Авто A/localization.test.ts:66,83,100,121,149,213,263,297,322. Защищённые поля, сохранность оригинала, отзыв, устаревшие и частичные переводы. A/load.ts:80–92 проверяет Ajv и версию до freezeSnapshot, :101 загружает конечный список параллельно с изоляцией чтения. A/localization.ts:236–261 копирует запись и применяет только принятые патчи. Идентификаторы не переводятся. 5. Авто A/routes.test.ts:444 на временной директории подтверждает invalid-file. 6. Ревью A/check.ts:27 и авто для stale. На штатной копии validation вернула 0 проблем. Coverage по clades и stratigraphy показало 0 из 1193 и 1538, для vocabulary 97 из 419. Отсутствие перевода допускает английский fallback. В изолированной копии изменение одного символа sourceHash у Aardonyx.displayName дало stale, одну проблему и exit 1. Снимок не менялся.

### web-foundation · 14

1–2. Проба Chrome Dev 162.0.8222.0, Playwright, изолированный профиль, localhost:3217 production. ru-RU на / открыл /ru. При выборе Русский из /en/catalog?page=9999 сохранены путь и параметры. После посещения /ru корень снова открыл /ru. Ревью W/i18n/routing.ts и проба fr-FR для fallback en. 3–5. До hydration ThemeToggle вычисляет disabled через useSyncExternalStore, проверено кодом. Системная смена на dark применилась. После ручного выбора и reload сохранился light. Дальнейшую смену системного режима после ручного выбора закрепить тестом.

6–9. Реальные ключи W/lib/paleo-queries.ts:7–14 включают lang, genus либо параметры списка. Результат SSR при прямом входе в каталог — 24 карточки без повторного браузерного fetch до поиска. Два вызова getQueryClient в серверной пробе дали разные объекты, данные первого отсутствовали во втором. Серверный маршрут → Query → paleo-api → публичный origin. Клиентские точки Providers, Shell, Catalog, GenusRecord, Preview не импортируют A/load или серверный снимок. В клиентский граф попадает локальный реестр с метаданными, а не файлы API. W/i18n/request.ts выбирает словарь после hasLocale. Проверка production-сборки не доказывает отсутствие любых будущих утечек.

10–14. Подмена fetch в изолированном процессе Bun, новый ключ на случай, вызов fetchQuery с listGenera. При 200 и теле {} один вызов и {} в кеше, при 200 и тексте bad — SyntaxError без данных. При 404 и 503 с тем же текстом — PaleoHttpError соответствующего статуса, один вызов на сервере. В браузере перехватить запрос списка после заполнения поиска. HTTP 503 и обрыв сети дали по две попытки, 400 одну. На главной при refresh с JSON not_found видны исходное описание и неверное сообщение R2. Нужны постоянные проверки гидратации, отказа SSR с восстановлением на клиенте и ошибок контракта всех четырёх методов.

### dinosaur-catalog · 18

1–4. Проба /en/catalog и /ru/catalog, обе темы. 24 карточки, один link на род, число 1436. TaxonName:12–29 выводит отличающееся имя перед курсивом. При compositionstart и вводе Tyranno через 450 мс URL ещё исходный, через 500 мс после compositionend — ?q=Tyranno и 3 результата. Очистка вернула фокус в input. Два уточнения Aard → Tyranno и один Back вернули исходный URL. При задержке Aard 1400 мс и правке через 420 мс остались три совпадения Tyranno. Нулевая выдача после retry. Отдельно воспроизведён R1 настоящим Meta+click до debounce.

5–8. Next → ?page=2, фокус catalog-results, scrollY 228, Back и Forward восстановили первую и вторую выдачи. При уходе с позиции 570 на Agrosaurus и возврате получено 570. При page=9999 отображается Page unavailable и First page, URL не переписан. На сбое поиска предыдущая выдача с Aepisaurus осталась, доступны alert и Try again. После снятия перехвата повтор дал 0 совпадений. Визуальную неподвижность при всех сочетаниях задержки и ошибки пагинации отдельно не измеряли.

9–11. Прямые Tyrannosaurus EN/RU — 200, NoSuchGenus — 404. Счётчик перед API на 5218 для прямого dev GET /en/catalog/Aardonyx дважды зарегистрировал по два GET с lang=en, для NoSuchGenus один. W/proxy.ts:27–39 делает предварительную проверку статуса до потока, G/page.tsx:20 отдельно загружает данные. Повторную работу измерить до изменения, сохраняя настоящий HTTP 404. Ревью G/record.tsx:62–76 для ошибки без данных. При data и error после фонового refresh ветвь alert не выполняется, требуется отдельная проба с устаревшим кешем.

12–16. Авто W/lib/genus-imagery.test.ts:6 и проба декодирования всех 30 WebP. 10 работ по 3 ширины, ноль несовпадений naturalWidth с именем файла. Видимые Steveoc 86 и CC BY-SA 4.0, соседние карточки без изображения. При запрете WebP показано Illustration unavailable. CSS grid резервирует строки, object-fit contain и aspectRatio сохраняют пропорции. На трёх обычных загрузках позиция первого названия 605,59 px. Повторный поиск возвращал рабочее изображение. Нужна автоматическая проверка координат до и после медленной загрузки, сбоя и повторной вставки, включая подписи.

17–18. На 320 px с touch и reduced motion открыть иллюстрацию Tyrannosaurus и нажать Escape. Фокус в диалоге, затем на триггере. Доступны подпись, автор и источник. Ревью G/genus-figure.tsx:20–58 и U/image-lightbox.tsx:14–54. Измерить отдельно вписывание при низком viewport и длинном переводе.

### app-shell · 15

1–4. Главная и каталог в production, 6 пунктов стенда в development, текущий Catalogue на Agrosaurus. S:211–227 вычисляет page и location, будущие ссылки в обычном dev — span с aria-disabled. Клавиатурный обход всех отключённых пунктов требует постоянной проверки.

5–8. Tab открывает skip. Первый тест тапнул за перекрывающей кнопкой skip при сохранённом фокусе и получил timeout. После перевода фокуса следующим Tab меню открылось. На 1023 px тап открыл панель, 1024 px вернул фокус на ссылку бренда. При мобильном выборе главной в RU фокус MAIN, блокировка снята. S:95–140 поддерживает высоту и focusin. Проверить отдельно фокус при browser zoom и длительном свайпе.

9–11. Язык сохраняет страницу, см. web-foundation и X1. Четыре смены 1023/1024 с паузой 65 мс и повторным открытием оставили 0 диалогов, ссылку в фокусе, атрибут блокировки отсутствует. При reduce управление доступно. Физические safe areas не проверены.

12–15. На localhost:3218 в dev для EN/RU выбор #controls не добавил историю, Home → Back восстановил стенд и #controls, Forward вернул Home в EN. В production промежуток 24 px, sticky и фон проверены по S и globals.css:387–416. Длинные подписи и произвольное увеличение шрифта в шапке требуют отдельной визуальной регрессии.

### design-system · 20

1–5. Пробы EN/RU × light/dark. На 1280×800 проверялся каталог, на 320×800 каталог и род. axe-core 4.14.1, WCAG A/AA до 2.2, X1 воспроизведён также в открытой мобильной панели. В закрытой панели при 320 на каталоге и странице рода эти прогоны дали 0 violations. Это ограниченная выборка. Для body сравнение вычисленных цветов через sRGB canvas дало светлая/тёмная соответственно foreground 14,27/17,29, muted-foreground 5,35/7,42, brand-text 5,14/9,31, ring 4,61/9,31 и input 3,65/4,28 к фону. Отдельные состояния hover и подложки не исчерпаны. При forced colors, корне 200%, line-height 1,5, letter-spacing 0,12em, word-spacing 0,16em, отступе абзаца 2em каталог на 320 не расширил документ. У RU Tyrannosaurus при увеличении и интервалах scrollWidth 305, clientWidth 320. Это эмуляция, не системный zoom. Шрифты локальные, font-synthesis none, начертания Literata italic определены.

6–10. На стенде в EN/RU пустой Enter показывает ошибку, после x — подтверждение. Readonly и disabled проверены по Controls:55,76–83. Tooltip появляется по фокусу, Escape закрывает. Без CSS-анимаций в обеих темах Tab и Shift+Tab остались внутри диалога, Escape вернул фокус Open dialog. Удержание подсказки указателем не измерено.

11–17. Skeleton скрыт через aria-hidden, loading и alert раздельны. Обновление с ошибкой см. R2. Обычная смена темы дала dark, повторное действие Enter через 120 мс вернуло dark, reduce дал light, отключение CSS — dark, без startViewTransition — light. После стабилизации нет data-reveal и активных анимаций. Проверена конечная тема, покадровое мерцание не исключено. Якоря работают через href, CSS smooth только при no-preference. Режим без JS отдельно не запускался.

18–20. Обе локали dev-стенда доступны, повтор загрузки изменил число aria-busy=true с 1 до 0 за окно наблюдения 2200 мс. Прямой production GET обоих адресов вернул 404.

### code-conventions · 17

1 — сверка A. 2–4 — fixtures, реальный граф и A2. 5 — отрицательная проба contracts. 6 — R4 и допустимые исключения. 7 — ревью клиентских цепочек и build. 8 — expectPublic и Q1, сценарий с удалением поля схемой ожидает K. 9 — D1 и HTTP-пробы. 10 — A/public.ts и Q3. 11 — браузерная база без переноса стилей. 12 — карта регрессий, исправлений в этом change нет. 13 — чистая установка и снимок CI. 14 — ограничения ниже. 15–16 — временный Git и commit-msg. 17 — исключения и журналы. Прохождение проверки процесса не означает завершённую миграцию.

### Производительность и открытые вопросы

Chrome Dev headless, desktop 1280×800, локальный production, одна страница, три последовательных захода на /en/catalog без сброса HTTP-кеша. responseStart 5,1 / 4,4 / 5,3 мс, FCP 64 / 48 / 44 мс. Сумма layout-shift без recent input за первые 600 мс нулевая. От метки перед fill до обнаружения трёх карточек для Tyranno 357,2 / 345,8 / 353,5 мс, включая 300 мс ожидания и накладные расходы Playwright. Это не INP, не полевой CLS и не бюджет. Нет измеренного улучшения.

| Сигнал и место | Решение и уверенность | Когда перепроверить |
|---|---|---|
| C/catalog.tsx:34,99,145–155 | Гипотеза, средняя. Map удаляет заменённые ключи, накопление вытесненных записей истории возможно | R, профиль памяти долгой сессии, Back после ветвления |
| L/theme-toggle.tsx:16–31,103–134 | Нужен замер. Обработчик снимается в finish, отдельной очистки при unmount нет. Мерцание Chrome Dev открыто | R, прервать переход навигацией, проверить слушатели и кадры на машине владельца |
| S:330 и U/label.tsx:4 | Три сигнала jsx-a11y не подтверждают нарушения, высокая уверенность. Делегирование нативных ссылок, htmlFor передан вызывающим кодом | При изменении DOM проверить имя, Enter и label. Не добавлять лишние роли |
| L/dev/design-system/loading-demo.tsx:52 и page.tsx:66 | Ложные срабатывания unstable-nested-components, высокая. Это t.rich с render callback | Если callback станет компонентом, повторить ревью |
| A/snapshot.ts:10 | Узкое приведение после рекурсивного freeze JSON. Гарантия проверена тестом :297 | При появлении Map, функций или циклических объектов пересмотреть |
| C/genus-image.tsx:32–35 | Локальные готовые варианты объясняют no-img-element. Инвариант непустого массива держится на реестре и тесте, не на типе | T, при смене пайплайна проверить непустой tuple, sizes, отсутствие скачка и fallback |
| W/lib/genus-imagery.test.ts:9 | Интеграционное чтение опубликованного снимка допустимо по 03.02. Тест не импортирует реализацию | G, документировать зависимость и повторять при обновлении снимка |
| A/routes.test.ts:369–380,410,422 | expect.any(String) даёт сигналы any из библиотеки. Это matcher, не доверие к ответу. Отдельная проблема Q1 | При смене test runner проверить типы и негативный ответ |
| G/record.tsx:43, C/catalog.tsx:370, L/theme-toggle.tsx:64 | Пустая цитата должна перейти к DOI или URL. Защитная цепочка родителя нужна по сценарию отсутствия. Feature detection нужна старым браузерам | H/R, проверить пустую строку, отсутствие родителя и API перед удалением защит |
| G/page.tsx:36, A/routes.test.ts:56,359–361 | async без await и защитные optional chains — сигналы пилота, не самостоятельные ошибки поведения | T, учесть частичную инициализацию afterAll и некорректный JSON |
| C/catalog.tsx:323, G/record.tsx:73, L/dino-preview.tsx:73 | Три void refetch. Ошибки отображаются через Query, сам void не обрабатывает reject. Неперехваченный reject при испытанных 400/503 не доказан | H, проверить throwOnError, отмену и повтор до ignoreVoid false |
| W/app/globals.css:122,572 | !important объяснён компенсацией Radix. Белая подложка видна в обеих темах, сама по себе не доказывает дефект | S, проверить прозрачные работы и контраст, согласовать роль подложки |
| W/lib/utils.ts:1, apps/web/components.json:15–21 | cn служит точкой импорта генератора, hooks пока без потребителя. Не создавать пустую папку | F, проверить результат генерации в копии и обновить aliases вместе с переносом |
| W/lib/query-client.ts:4–27, W/app/providers.tsx:8–14 | Новый клиент на сервере и единый в браузере ожидаемы. Дополнительные серверные экземпляры не доказывают утечку | H, замерить сериализацию и повторную работу, не делить кеш между запросами |

**Ограничения.** Реальные скринридеры, физические устройства, Safari, полноценный zoom, покадровый визуальный анализ и длительный профиль памяти не подтверждены. Эмуляция и axe их не заменяют. Нужны исходные визуальные сравнения перед рефакторингом. Ограничения ранее принятых проверок остаются в обоих журналах технического долга.

## Контроль полноты и передача

Дополнительная сверка дерева по расширениям, без пересечения групп.

| Группа | Число | Метод |
|---|---:|---|
| TS и TSX | 25 + 29 | 12 API, 41 web, 1 contracts. Сверка каждого пути с графом и проверками типов |
| MJS, CSS, shell | 10 + 1 + 1 | Flat config, ручной просмотр границ и скриптов, Stylelint, браузер |
| JSON | 21 | 18 документов разобраны как JSON, три tsconfig проверены компилятором с поддержкой комментариев. Наборы ключей EN/RU совпали для обычных и design-сообщений |
| WebP, WOFF2, TXT | 30 + 6 + 2 | Декодирование, ширина, реестр, сигнатуры шрифтов, связи с layout и соседние лицензии |
| Markdown | 53 | Нормативные источники, сценарии, инструкции, долг и история. Архивы прежних продуктовых изменений учтены как исторические материалы, без повторного ревью каждого старого решения |
| YAML и YML | 7 + 1 | Конфигурация, метаданные шести архивов, CI. Строгая валидация относится к действующим specs и change |
| Прочее | 11 | Три .gitignore, два hooks, .prettierignore, LICENSE, два .gitkeep, .env.example, bun.lock. Проверка назначения, установки и исключений |
| Всего | 197 | Независимая сверка с инвентаризацией A |

Дополнительные пробы. Браузер fr-FR без cookie выбрал /en. Исходный HTML обеих главных содержит Therizinosaurus. В обеих локалях у трёх маршрутов одинаковый title. Переключение языка страницы Tyrannosaurus в обоих направлениях сохранило ключ и сменило h1. При повторе поиска aard после очистки первая подпись вернулась точно на прежнюю координату Y (605,59 в EN и 601,59 в RU), картинка декодировалась в обоих случаях.

Локальный финальный bun run check — 20/20, 317 expect, два известных предупреждения, штатная локализация без проблем. Сообщение об одной проблеме внутри отрицательного теста ожидаемо. Валидация openspec validate --all --strict — 8/8. Сборка проверена дважды на исходном SHA. В рабочем дереве менялись только документы change и журналы долга. Временные серверы остановлены.

**E.** [Сводка и зависимости этапов 3–10](summary.md) учитывают 29 ID. A–D проверены в пределах описанных ограничений. Владелец согласовал результаты и 11 следующих changes. Основной план обновлён. Открытые проверки и риски переносятся в следующие этапы, исправления в Audit не вносились.
