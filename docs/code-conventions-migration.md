# DinoWiki · План полной миграции соглашений

Ветка `chore/code-conventions`, исходный коммит `c9fb8cd`. Не переключать ветку, не создавать отдельные ветки для этапов. Цель — пройти всю миграцию подряд. Merge в main только после завершения всех этапов и общей проверки.

## Точка продолжения

Этап 1 завершён. [Архив establish-code-conventions](../openspec/changes/archive/2026-12-26-establish-code-conventions/verification.md) содержит результаты проверок, [карту решений](../openspec/changes/archive/2026-12-26-establish-code-conventions/decisions.md) и задачи. Действует [спецификация code-conventions](../openspec/specs/code-conventions/spec.md). Для ранних ADR владелец согласовал содержательную реконструкцию без выдуманной индивидуальной нумерации.

Audit выполнен на 2880e8e. Владелец согласовал [результаты](../openspec/changes/archive/2026-12-26-audit-code-conventions/audit.md) и очередь из 11 changes.

Этап G завершён. [Архив и проверка](../openspec/changes/archive/2026-12-26-protect-migration-scenarios/verification.md) фиксируют 54 теста, изоляцию типов, проверку отрицательных сценариев и восемь числовых baseline. Владелец согласовал 25/25 задач.

Этап B завершён. Владелец согласовал 12/12 задач и финальное ревью. [Архив и проверка](../openspec/changes/archive/2026-12-27-correct-web-interactions/verification.md) фиксируют исправления R1, R2, X1 и X2, 66 локальных тестов, 10 дополнительных сценариев WebKit и восемь совпавших baseline. Исключение axe удалено.

Этап T завершён. [Архив и проверка](../openspec/changes/archive/2026-12-27-align-workspace-types/verification.md) фиксируют 14/14 задач, общую строгость пяти проектов, CLI и Language Server, 71 уникальный тест, три полных прогона WebKit по 31/31 без retries и совпадение восьми baseline. Владелец согласовал локальный baseUrl в web и принял результаты.

Этап M завершён и согласован. [Архив и проверка](../openspec/changes/archive/2026-12-27-normalize-format-and-imports/verification.md) фиксируют 12/12 задач, пять основных коммитов и дополнительный 4b56971 для защиты индекса Git. A5 закрыта. Два повторных прохода без diff, 71 уникальный тест, Chromium и WebKit по 31/31, восемь совпавших PNG и восемь JSON геометрии.

Этап K завершён и согласован. [Архив и проверка](../openspec/changes/archive/2026-12-27-define-public-schemas/verification.md) фиксируют 11/11 задач, реализацию a32770f, правило type и interface, 84 проверки совместимости 21 публичного типа, совпадение 23 HTTP-ответов и проверку 2872 подробных записей. Клиентский JS вырос на 46 байт gzip. Импорт констант не включил Zod в клиентские чанки. Локально прошли 77 уникальных тестов, Chromium и WebKit по 31/31.

Этап P завершён и согласован. Реализация 907fec7. [Проверка align-paleo-responses](../openspec/changes/archive/2026-12-27-align-paleo-responses/verification.md) фиксирует совместимость 21 типа K, совпадение 23 контрольных ответов и 1476 ответов справочников, 2872 пары путей к роду и 81 уникальный тест. Владелец согласовал переход от исходной записи к GenusDetail для закодированного имени секции genera. D2 и T5 закрыты в реализации.

Этап H завершён и архивирован. Реализация 55e122b. [Проверка validate-web-responses](../openspec/changes/archive/2026-12-27-validate-web-responses/verification.md) фиксирует закрытие D1 и дополнительное ревью сборки. Zod Mini остаётся возможной будущей оптимизацией вне обязательной очереди.

Этап F завершён и архивирован. Реализация 4c75ab3, архитектурные проверки 82f5edc. [Проверка isolate-web-features](../openspec/changes/archive/2026-12-27-isolate-web-features/verification.md) фиксирует закрытие A2, A3 и F-R1–F-R4. Владелец принял 17/17 задач.

Этап R завершён и архивирован. Владелец принял 19/19 задач. [Проверка simplify-web-components](../openspec/changes/archive/2026-12-27-simplify-web-components/verification.md) фиксирует закрытие T4, T7, D3, R3–R6, результаты профилирования и совпадение эталонов в Chromium и WebKit.

Этап C завершён и архивирован. Реализация a930975. Владелец принял 9/9 задач. [Проверка localize-domain-styles](../openspec/changes/archive/2026-12-27-localize-domain-styles/verification.md) фиксирует закрытие C1 и C2, 113 уникальных тестов и побайтовое совпадение 16 PNG и 16 JSON. После C завершён отдельный этап [refactor-app-shell](../openspec/changes/archive/2026-12-28-refactor-app-shell/verification.md), коммит 7156029.

**Z · 28 декабря 2026.** Оба P1 устранены. [Итоговая проверка](../openspec/changes/archive/2026-12-28-verify-conventions-migration/verification.md) охватывает 31488e3 и локальную защиту от пропусков. Владелец принял результаты. Z архивирован, 17/17 задач. Сценарии перенесены в [code-conventions](../openspec/specs/code-conventions/spec.md). В Quality обновлены checkout, setup-node и upload-artifact до v7 без изменения матрицы и setup-bun@v2. Последний успешный CI на 31488e3 предшествует защите от пропусков и обновлению Actions. Перед merge подтвердить Quality на итоговой ревизии.

## Порядок работы в новом чате

1. Проверить `git branch --show-current`, `git status --short`, `git log -1 --oneline`, `openspec list --json`. Сопоставить результат с журналом ниже. Не затрагивать чужие изменения. Если текущий этап открыт, не дублировать его.
2. Прочитать AGENTS.md и локальные инструкции, openspec/config.yaml, применимые основные specs, архив предыдущего change и его результаты. После появления руководств читать нормативный docs/en/code-conventions.md и синхронный docs/ru/code-conventions.md. Проверить реальные scripts перед запуском.
3. Для одного этапа пройти Explore при необходимости, Propose, ревью и явное согласование спецификации владельцем. Только затем Apply. При существенном изменении требований повторить согласование. Даже Audit ведётся как самостоятельный OpenSpec change. При отсутствии изменения поведения использовать поддерживаемый процесс без искусственных продуктовых требований.
4. Сверить задачи и сценарии, записать доказательства, пропуски и остаточные риски. Выполнить применимые проверки по AGENTS.md и `openspec validate --all --strict`. Архивировать только проверенное. Снова проверить specs и ссылки после перемещения.
5. Обновить точку продолжения и журнал в этом файле, добавить путь архива и следующий шаг. Создать отдельный английский Conventional Commit для завершённого change с архивом и планом. Проверить git status и сообщить SHA. В журнале SHA собственного коммита можно восстановить через `git log -1 -- <путь-архива>`. Следующий change начать в новом чате Codex в этой же ветке. Не считать согласование предыдущего этапа разрешением на следующий Apply.

## Очередь и критерии выхода

Все 11 этапов очереди завершены. Порядок ниже согласован 26 декабря 2026 года. Первое число — позиция в очереди после Audit, второе сохраняет связь с исходными этапами 3–10. Буквы в колонке зависимостей обозначают changes, коды с цифрами — находки Audit. Не создавать changes заранее.

Сохранять текущий дизайн, функциональность, научную неопределённость и поведение за пределами явно согласованных исправлений. Постоянные регрессионные тесты запускать в CI с этапа G, включая все добавленные впоследствии проверки. Проверять, что CI обнаруживает намеренную регрессию в изолированной копии. Для визуальных сравнений до переносов сохранить обе локали и темы, мобильную и настольную компоновку.

| Порядок и этап плана | Change | Зависит от | Граница и критерий выхода |
|---|---|---|---|
| 1 · 3 | G — protect-migration-scenarios | Audit | Q1–Q4. Изолировать типы bun:test, добавить независимые API, RTL/user-event и Playwright проверки и включить постоянные регрессии в CI. Для D1, R1, R2, X1, X2 сохранить воспроизведение. Не закреплять ошибку как норму. Красный тест и исправление поставлять вместе в профильном change. |
| 2 · 8, ранняя часть | B — correct-web-interactions | G | R1, R2, X1, X2. Узкие исправления до переноса компонентов. Проверить модификаторы, доступные имена, названия страниц, локали и ошибки. Без редизайна. |
| 3 · 4 | T — align-workspace-types | G | A1, A4, T1–T3, T6. Общая база и три typecheck. Включать флаги после устранения диагностик. Координировать изменения metadata с K/P, optional props с R. Не подавлять остаток. |
| 4 · 4, механика | M — normalize-format-and-imports | T | A5. Форматирование и сортировка отдельными коммитами. Нулевой второй diff, ручная сверка side effects и исходных сценариев. |
| 5 · 5 | K — define-public-schemas | G, T | D2, основа D1. Zod 4 и вывод типов публичных моделей, списки языков и ошибок. Сверить сырой JSON, сравнить отдельные сборки константы и схемы, клиентский размер и SSR. |
| 6 · 6 | P — align-paleo-responses | K | D2, T5. Парсинг запросов, DTO, общие модели health и секций. Сохранить Ajv, статусы, открытые группы, пагинацию, точность и fallback. |
| 7 · 6→8 | H — validate-web-responses | K, совместимость с P | D1. Владелец — web, модуль paleo-api и политика Query. Единственный разбор до кеша для всех четырёх методов. Проверить невалидный 200, HTTP без JSON, сеть, 404, отмену и SSR. Можно начинать после K на совместимых ответах, завершить до F. |
| 8 · 7 | F — isolate-web-features | B, M, P, H | A2, A3. Сначала переносы, отдельно изменения зависимостей. Проверить реальные входы, shared, aliases, стили, сборку и отсутствие циклов. |
| 9 · 8 | R — simplify-web-components | F | T4, T7, D3, R3–R6. Поочерёдно Shell, Catalog, Genus и UI. Проверить фокус, URL, работу с предыдущими данными, отмену и повтор. Замерить стоимость двойного GET и рост Map до оптимизации. |
| 10 · 9 | C — localize-domain-styles | R | C1, C2. Сохранить каскад и тему, проверить 320, 1023/1024, 200%, обе локали, forced colors, reduced motion и отключённые эффекты. |
| 11 · 10 | Z — verify-conventions-migration | C и все предыдущие | Повторить матрицу и проверить все ID. Решить по данным судьбу warnings, ignoreVoid и pre-push. Чистая установка, сборка, CI, браузеры и проверка остаточного долга до merge. |

## Открытые проверки и риски

Для verify-conventions-migration (Z в очереди, V в запросе владельца) сохранён [отдельный аудит Shell на f04e337](../openspec/changes/archive/2026-12-27-localize-domain-styles/shell-audit.md). После C выполнен отдельный рефакторинг Shell. В Z повторены проверки §10.02, истории, фокуса и SSR. Действующие замечания приведены ниже.

[Реестр и исходные измерения](../openspec/changes/archive/2026-12-26-audit-code-conventions/audit.md) сохраняют координаты на 2880e8e, матрицу правил, пробы по каждому сценарию и ограничения. Перепроверять при переходе к соответствующему этапу. [Журнал EN](en/technical-debt.md) и [журнал RU](ru/technical-debt.md) обновлять синхронно.

- B — R1, R2, X1 и X2 исправлены и покрыты тестами. D1 остаётся за H. Проверить реальные объявления скринридеров, голосовое управление, физические устройства, Safari, browser zoom, клавиатуру и видимость фокуса. Эмуляция не закрывает эти проверки.
- T → Z-Catalog — [исправление b64d5ae](../openspec/changes/archive/2026-12-28-preserve-catalog-input-before-hydration/verification.md) сохраняет ранний ввод. Согласованное ограничение H5b сохраняется. При обновлении Bun или TypeScript перепроверить необходимость baseUrl.
- M — для сортировки использовать только `bun run sort:imports`. При изменении блока импортов layout или сортировщика пересмотреть исключение для globals.css и повторить проверки индекса Git. Побочные эффекты именованных зависимостей проверять вручную.
- K/P/H — сравнить вес браузерных сборок и стоимость SSR, проверить приватность сырых ответов, ноль, односторонние интервалы, ошибку предзагрузки и обновление устаревших данных.
- F/R/C — проверить весь граф и CSS вручную в дополнение к автоматике. Проверить длительные сессии, размонтирование, мерцание Circular Reveal в Chrome Dev, изображения при медленной загрузке и отказе, низкий viewport, длинные подписи, touch, клавиатуру и выключенные эффекты. Отдельно проверить якоря без JS и удержание tooltip указателем.
- Z-Shell — [исправление 31488e3](../openspec/changes/archive/2026-12-28-restore-shell-focus-on-interrupted-close/verification.md) восстанавливает видимый фокус после прерывания закрытия Drawer.
- Z — текущий режим предупреждений сохранён, pre-push выключен, простые inline-регулярные выражения в тестовых локаторах разрешены. Владелец сохранил ignoreVoid: true и отложил остальные P2/P3. Для пропусков согласован вариант A с проверкой каждого проекта Playwright.

## Исторические входные данные Audit

Формат реестра для повторного аудита включает для каждой находки ID, область, файл и строку на проверенной ревизии, правило, доказательство, влияние, приоритет P0–P3, уверенность, рекомендацию, проверку и статус. Различать подтверждение, гипотезу, ложное срабатывание, исключение и необходимость измерения. Полный отчёт хранить с Audit. Долгосрочный долг вести в существующих docs/{en,ru}/technical-debt.md. Мерцание Circular Reveal в Chrome Dev уже известно. Не закрывать по отсутствию сбоя в другом окружении.

- Explore на исходном дереве: 54 TS/TSX, 20 проходящих тестов в 3 файлах. noUncheckedIndexedAccess 15 web, exactOptionalPropertyTypes 2 web и 1 API, noImplicitReturns 2 web. Interface-first 9, no-unnecessary-condition 8, prefer-nullish-coalescing 1, non-null assertions 10 в тестах API. Диагностики пересекаются, пересчитать.
- strict-boolean-expressions 35, экспериментальная настройка 19. Группа unsafe и assertions 26. no-floating-promises 1 в node:test, игнорирование void скрывает ещё 3 refetch. require-await 1. projectService не нашёл contracts. Замена node:test на bun:test в web пока не разрешает типы.
- Шесть вложенных тернарных выражений в catalog, genus-image, taxon-name, controls и shell. Три сигнала jsx-a11y на делегировании Shell и Label требуют ручной проверки. Не добавлять ложные роли. Проверить корневой eslint.config.mjs, исключение no-img-element и время hooks.
- Shell и Catalog: JSX-функции, IME, draft/URL, таймеры, focus, history.state, карта позиций, предыдущая выдача при ошибке, обновление при рендере. SearchField теряет className. Проверить aria-current, восстановление фокуса панели при переходе через 1024 px, повторные действия ThemeToggle и очистку.
- Genus: keys изображений и записи, variants[0], размеры, ссылки и намеренный fallback citation/doi/url, nullability classification, filter(Boolean), научные интервалы. Проверить реестр иллюстраций, зависимость теста от снимка, белый фон, селектор .image-lightbox .genus-image, стили Shell и каталога в globals.css.
- Проверить SSR providers, Preferences, proxy и повторные запросы при 404, динамические i18n imports, cn и shadcn aliases. В API проверить health, clades, stratigraphy, чтение языка, нормализацию поиска, isTranslation, Object.entries, freezeSnapshot, сырые JSON и as T в тестах. Пересмотреть regex в routes, load, source-hash, параметрах web, Shell и тесте изображений.

## Финальная проверка до merge

На итоговом коммите воспроизвести установку по lock, полный check, production build, строгую валидацию всех specs, архитектурные, контрактные, научные, E2E и браузерные проверки. Сравнить с исходными сценариями, внешним видом и измерениями. Проверить обе темы и локали, мобильное управление, клавиатуру, прерывания, reduced motion и отключённые эффекты. Проверить успешный CI, архивы и коммиты всех этапов, отсутствие открытых блокирующих нарушений и незапланированных изменений. Зафиксировать итог для владельца до merge.

## Журнал передачи

| Этап | Статус | Подтверждение | Следующее действие |
|---|---|---|---|
| 1 | Архивирован | openspec/changes/archive/2026-12-26-establish-code-conventions, 18/18 задач | Audit завершён |
| 2 | Архивирован | [audit-code-conventions](../openspec/changes/archive/2026-12-26-audit-code-conventions/verification.md), 20/20 задач | Этап G завершён |
| 3 · G | Архивирован | [protect-migration-scenarios](../openspec/changes/archive/2026-12-26-protect-migration-scenarios/verification.md), 25/25 задач, 54/54 теста | Этап B завершён |
| 4 · B | Архивирован | [correct-web-interactions](../openspec/changes/archive/2026-12-27-correct-web-interactions/verification.md), 12/12 задач | Этап T завершён |
| 5 · T | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-align-workspace-types/verification.md), 14/14 задач, 71 уникальный тест | Этап M завершён |
| 6 · M | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-normalize-format-and-imports/verification.md) | Этап K завершён |
| 7 · K | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-define-public-schemas/verification.md), 11/11 задач, 77 уникальных тестов | Новый чат для align-paleo-responses |
| 8 · P | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-align-paleo-responses/verification.md), 14/14 задач, 81 уникальный тест | Новый чат для validate-web-responses |
| 9 · H | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-validate-web-responses/verification.md), 9/9 задач, 97 уникальных тестов | Этап F завершён |
| 10 · F | Архивирован | [Проверка](../openspec/changes/archive/2026-12-27-isolate-web-features/verification.md), 17/17 задач, 98 уникальных тестов | Этап R завершён |
| 11 · R | Архивирован | [Проверка simplify-web-components](../openspec/changes/archive/2026-12-27-simplify-web-components/verification.md), 19/19 задач, 112 уникальных тестов | Новый чат для C — localize-domain-styles |
| 12 · C | Архивирован | [Проверка localize-domain-styles](../openspec/changes/archive/2026-12-27-localize-domain-styles/verification.md), 9/9 задач, 113 уникальных тестов | Новый чат для Explore и Propose рефакторинга Shell |
| 13 · Shell | Архивирован | [Проверка](../openspec/changes/archive/2026-12-28-refactor-app-shell/verification.md), 7156029 | Выполнена проверка Z |
| 14 · Z | Архивирован | [Verification](../openspec/changes/archive/2026-12-28-verify-conventions-migration/verification.md), обе регрессии повторно проверены | Подтвердить локальные изменения в Quality перед merge |
