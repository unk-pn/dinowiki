# Design

## Context

Ветка chore/code-conventions, de4140e. Повторить из корня:

```sh
bun run lint:architecture
node_modules/.bin/depcruise -c dependency-cruiser.config.mjs -T json apps/web apps/api packages/contracts
```

Локально fixtures 12 и 35 модулей, проект 128 узлов по трём workspace, нарушений и runtime-циклов не обнаружено. В apps/web/src 46 TS/TSX, включая тесты. Нет features, shared и index.ts. Проверка наличия TS хотя бы в каждом workspace не доказывает покрытие feature. Граф учитывает литеральные пути и типы, не доказывает изоляцию CSS, файлового IO или данных контекста.

## Goals / Non-Goals

Устранить A2 и A3 из audit-code-conventions по §§04, 06, 11, 19. Сохранить регрессии G/B, типовые проекты T, порядок импортов M, контракты K/P и валидацию H. Не затрагивать ранний ввод, переработку JSX, оптимизацию Zod и будущие сценарии дизайна.

## Decisions

### Владельцы и рёбра

Пути от apps/web/src. L = app/[locale], C = L/(public)/catalog, G = C/[genus]. В таблице сгруппированы локальные связи. Внешние зависимости и публичный @dinowiki/contracts сохраняются.

| Сейчас | Цель и разрешённые связи |
| --- | --- |
| C/page → catalog, loading-results, params, routing, paleo-queries, query-client | Маршрут → features/catalog, i18n/routing, shared/lib. Вход отдаёт Catalog, CatalogLoading, parseCatalogParams, pageSize |
| C/catalog → params, search-field, loading-results, изображения, имена, UI, navigation, запросы | features/catalog владеет первыми четырьмя файлами вместе с catalog.test, params.test и test-utils. Прямые локальные импорты, далее shared и общая навигация |
| G/page → record, routing, paleo-api, paleo-queries, query-client | Маршрут → features/genus (GenusRecord), routing, shared/lib |
| G/record → genus-figure, C/loading-results, C/taxon-name. G/genus-figure → C/genus-image, C/taxon-name | features/genus владеет record и genus-figure. Единственный пользователь LoadingResults — record, перенести эту функцию туда. CatalogSkeleton и CatalogLoading остаются в catalog. Уходит цепочка record → loading-results → search-field и params |
| C/genus-image и C/taxon-name используются обоими сценариями, lib/genus-imagery и тест обслуживают реестр | shared/components/paleo для GenusImage и TaxonName, shared/lib/genus-imagery и соседний тест. Данные не импортируют UI |
| components/ui → lib/utils, локальные примитивы | shared/components/ui сохраняет button, dialog, image-lightbox, input, label, separator, skeleton, tooltip. cn в shared/lib/utils. Lightbox принимает содержимое, не знает о роде |
| lib/paleo-queries и query-client → paleo-api, рядом paleo-queries.test | shared/lib, сохранить отдельные модули. Запросы используют также главная и её preview, транспорт нужен proxy. Не дублировать ключи |
| L/layout → globals.css, providers, routing. L/(public)/layout → L/app-shell → components/app-shell/shell, theme-toggle, i18n | Shell переместить к L/app-shell. Оставить layout, тему, язык, шрифты с лицензиями, CSS и навигационную композицию в app. app/providers → shared/lib/query-client → paleo-api для политики ошибок |
| L/(public)/page → L/dino-preview → API и запросы. L/dev/design-system/page → app-shell, controls, loading-demo, UI | Оставить локальный preview с тестом и демонстрации в app, обновить пути к shared. Preview обслуживает только главную, не использует поиск или GenusRecord |
| C/test-utils → L/test-utils ← L/dino-preview.test | Общие JSDOM и cleanup в shared/testing/test-utils.tsx. Рендер Catalog остаётся в feature. Production не импортирует тесты |
| proxy → routing, paleo-api. i18n/navigation → routing. i18n/request → routing и четыре JSON. E2E geometry/navigation → en/ru | Сохранить пути. routing, navigation и messages подчинить правилам shared, request и proxy считать серверными корнями без доступа к features. JSON дизайна по-прежнему только для разработки |

Вне src сохранить конфигурации Next, PostCSS, TypeScript, тестовый сервер и E2E как инструментальные потребители. Обновить components.json (components, ui, lib, utils, hooks), README и ссылки в действующих руководствах. Путь @/* уже разрешён в src/*. Не создавать пустой hooks.

### Публичная поверхность

```ts
// features/catalog/index.ts
export { Catalog } from './catalog';
export { CatalogLoading } from './loading-results';
export { pageSize, parseCatalogParams } from './params';

// features/genus/index.ts
export { GenusRecord } from './record';
```

```ts
// Два разных маршрута app
import { Catalog, CatalogLoading, pageSize, parseCatalogParams } from '@/features/catalog';
import { GenusRecord } from '@/features/genus';
```

Внутри catalog использовать ./params, из обеих features — @/shared/components/paleo/taxon-name. Нет shared/index.ts, промежуточных barrels, экспортов для тестов или по умолчанию во входах. Отдельные server.ts и client.ts требуют самостоятельного потребителя и ревью. Сейчас оба входа читает серверный app. Не ставить use client на index, оставить границы на Catalog, GenusRecord и интерактивных листьях. Не переносить серверные импорты в эти входы.

Прямой обмен через публичный API другой feature противоречит AGENTS.md, §04.02 и основной спецификации. Переход по URL и композиция в app сохраняют независимость. Ни типы, ни глобальный store, ни провайдер не служат каналом обмена.

### Исполняемые ограничения

1. Сохранить dependency-cruiser.config.mjs, tsPreCompilationDeps, проверку runtime-cycle и workspace. В architecture.mjs отдельно от общих fixtures сверить список исходников с графом и проверить обе цепочки page → index → реализация. Для fixtures F1 использовать миниатюрный проект с теми же маршрутами. Проверять достижимость по runtime, не считать тип или side-effect потреблением компонента.
2. В architecture-rules.mjs классифицировать разрешённые зоны src из таблицы, отклонять неизвестные исходники и выходы через вспомогательные файлы вне src. Учитывать тесты, alias и относительные пути после разрешения. Запретить инфраструктуре импорт UI, production → тесты и внутренний импорт собственного входа. Ограничить прямые локальные зависимости providers клиентом запросов и проверить транзитивный путь к features и paleo-queries.
3. Для директив, имён импортов и явных реэкспортов использовать существующий TypeScript AST совместно с разрешёнными рёбрами. Сверить точные пары имя/источник двух входов. Из всех use client пройти runtime-граф с множеством посещённых узлов до server.ts, server-only, next-intl/server, next/root-params, next/headers, node:*, proxy и request. Сохранять предшественников для диагностики. Не исключать типы из проверок владения. Чисто типовые циклы внутри владельца допускает существующий положительный fixture, новых циклов не вводить.
4. ESLint оставить проверку синтаксиса и порядка импортов, без дублирования графа строковыми масками. Проверить реальные правила для новых путей, исключения изображений, scripts/import-order.mjs и неизменный порядок CSS. Автосортировка только bun run sort:imports.
5. Вручную сверить контексты, вычисляемые импорты, транзитивные пакеты и CSS. Для .image-lightbox .genus-image и .catalog-card-media .genus-image передавать ограничения размера самому изображению через явный класс варианта, сохранить специфичность и вычисленные размеры. Общие правила изображения принадлежат научному компоненту. Оставить порядок глобального CSS, не вводить новый способ стилизации.

### A3

После повторного поиска потребителей удалить неиспользуемый Preferences, закрыть buttonVariants и paleoKeys. В apps/api/paleo/localization скрыть Translation и translationStatuses, тестировать через входные данные createLocalization с сохранением отрицательных проверок. Отделить исходные записи и таблицу прав в соседний внутренний модуль данных, который импортирует производственный getGenusImagery. Убрать экспорт реестра из модуля поиска. Разрешить доступ к исходным записям только модулю поиска и соседнему тесту, проверить отрицательным fixture. Тест перечисляет все ключи без разбора исходного кода. Сверять каждую запись через getGenusImagery, снимок и файлы. Простая выборка известных родов пропустила бы ошибочный ключ. Проверить потребителей генераторов и лицензии. Не менять HTTP.

## Risks / Trade-offs

Один change, около 28 перемещений из 46 TS/TSX (7 catalog, 2 genus, 2 научных компонента, 8 UI, 7 lib, Shell и DOM-помощник), два новых входа, одно удаление. Оценка не включает правки импортов. Разделение на shared и features сократило бы каждый diff, но потребовало бы дважды проверять пути и временно сохранять связи с каталогом. Предпочтительны отдельные проверяемые шаги внутри F. Сначала механические переносы общей части, затем разрыв связей и перенос каждой feature с подключением входа в одной рабочей итерации. Не оставлять промежуточных обходов. При сбое вернуть только изменения проблемного шага и повторить его проверки. Если потребуется менять поведение или публичный контракт, остановиться для нового согласования.

Основные риски — перенос кода в клиентский bundle, ранний streaming до 404, потеря тестов и изменение геометрии. Измерения и условия остановки приведены в verification.md.
