# Общая строгость TypeScript · этап T

## Context

Локальная диагностика c695365, TypeScript 5.9.3. Сравнение с [Audit на 2880e8e](../2026-12-26-audit-code-conventions/audit.md), [изоляцией G](../2026-12-26-protect-migration-scenarios/verification.md) и [проверкой B](../2026-12-27-correct-web-interactions/verification.md). Все пять проектов проходят с текущими настройками. Использованы существующие типы .next без новой генерации. Это измерение tsc, полный цикл сборки предстоит на Apply.

Из корня запускать для каждого пути сначала без дополнительных флагов, затем отдельно с каждым из трёх флагов таблицы и совместно со всем набором ниже.

```sh
node_modules/.bin/tsc -p "$project" --noEmit --incremental false --pretty false \
  --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes --noImplicitReturns \
  --noImplicitOverride --noFallthroughCasesInSwitch --verbatimModuleSyntax \
  --forceConsistentCasingInFileNames --noUncheckedSideEffectImports --allowJs false
```

| project | noUncheckedIndexedAccess | exactOptionalPropertyTypes | noImplicitReturns | Вместе |
|---|---:|---:|---:|---:|
| packages/contracts | 0 | 0 | 0 | 0 |
| apps/api | 0 | 1 | 0 | 1 |
| apps/web | 9 | 2 | 2 | 13 |
| apps/web/tsconfig.tests.json | 14 | 1 | 1 | 16 |
| apps/web/e2e | 2 | 0 | 1 | 3 |

Из 33 сообщений 10 повторяются в web и тестах по файлу, позиции и коду. Уникально 17 + 3 + 3 = 23. Из 15 индексных ошибок web в Audit шесть теперь видны отдельно в genus-imagery.test.ts. Ещё три позиции добавились в E2E. В API и contracts числа прежние. Архивные десять non-null assertions из тестов API уже отсутствуют. Обход NonNullExpression в отслеживаемых TS/TSX даёт ноль. Девять объектных алиасов T1 остаются. В bun run lint только A4, предупреждение Q4 исчезло после G.

## Goals / Non-Goals

Закрыть §07.01 и A1, A4, T1–T3, T6 в границах [очереди миграции](../../../../docs/code-conventions-migration.md). Публичные сигнатуры и семантика ответов сохраняются. Оставить схемы и проверку успешного JSON для K/P/H, предикаты T5 для P, history.state и aria-current для R, политику refetch и отмены для H, изменение ignoreVoid для Z. Механика M и архитектура F идут отдельно.

## Decisions

### Порядок и файлы

1. **Contracts и база.** Оба приложения потребляют packages/contracts/index.ts независимо. Его проверять первым, без изменения экспортов. В корневой tsconfig.base.json вынести восемь обязательных настроек §07.01, включая действующий skipLibCheck, и noImplicitReturns. Подключить в packages/contracts/tsconfig.json, apps/api/tsconfig.json и apps/web/tsconfig.json после устранения ошибок. Сохранить локальные target, module, lib, types, JSX, пути, плагины и охват файлов. API уже включает проверку индексов, override и switch, contracts и API используют verbatimModuleSyntax. Сохранить types: [] у contracts. Не переносить настройки окружений в базу. Оставить apps/web/src/tsconfig.json навигатором редактора с двумя ссылками G, тестовый и E2E проекты наследуют web. Проверить allowJs false и noUncheckedSideEffectImports на чистой генерации, CSS, Bun и сборке. Принять оба при сохранённом охвате и совместимости. При конфликте показать причину владельцу до изменения плана. Не добавлять заглушек модулей или исключений. Синхронно отразить фактический статус в docs/{en,ru}/code-conventions.md §07.01.
2. **API.** A1 — перенести @open-paleo/types 0.4.10 из корневого package.json в dependencies apps/api/package.json с точечным обновлением bun.lock. Проверить доступность schema.json и package.json в изоляции. В apps/api/paleo/routes.ts:129 добавлять paleogeography только при наличии объекта, сохранить проекцию и тип Response. Сравнить сериализованные ответы с полем и без него. В catalog.ts:281–288 передавать словари секций в обход с типизированным общим набором полей, проверяемым на каждой секции. Исключить утечку any из Object.entries, сохранить порядок, пути, description и dispute.summary. Для T1 использовать интерфейсы Field и Catalog, в localization.ts — Translation, CoverageField и Issue. Проверить совместимость со словарями без добавления произвольных индексных сигнатур.
3. **Web, данные.** Далее пути относительно apps/web/src. В lib/genus-imagery.ts:163–171 сохранить проверку собственного ключа и сузить прочитанное значение до spread. Это устраняет каскад необязательных полей в lib/genus-imagery.test.ts:44–51, genus-image.tsx:48 и [genus]/genus-figure.tsx:49. Перепроверить после первого исправления. Для GenusImageryEntry выразить минимум двух ширин кортежем и строить первый вариант из гарантированной ширины. Сохранить доступную первую запись после map и slice через явное построение головы и хвоста. В genus-image.tsx:35 брать src из полного непустого набора. Сохранить порядок srcSet и две ширины карточки. Проверить неизвестный род и унаследованные ключи.
4. **Web, параметры и HTTP.** Каталог расположен в app/[locale]/(public)/catalog. В params.ts:6–8 проверять единственность и наличие значения до trim и преобразования, сохранить NFC и сброс повторов. В [genus]/record.tsx:15 явно вернуть undefined для неподдерживаемой схемы URL, сохранить DOI и citation. В lib/paleo-api.ts:35,76 явно завершить readPaleoError для неизвестного кода, опускать отсутствующий signal, передавать исходный сигнал при наличии. Сохранить HTTP-статус, отмену и обработку не-JSON. Не расширять optional-типы. Проверить сигнатуры экспортов, контекстные типы обработчиков и пути разрешения и отклонения Promise. Не добавлять пустых catch или void для подавления диагностики.
5. **Web, сообщения и оболочка.** В i18n/request.ts заменить вычисляемые пути картой ленивых загрузчиков с литеральными импортами, полной по routing.locales, с проверкой вложенных ключей EN/RU и строковых значений. Сохранить override, notFound и загрузку Design только в development. В app/[locale]/app-shell.tsx:47 опускать href у недоступных пунктов, сохранить preview. T1 — интерфейсы CatalogParams, Reveal в theme-toggle.tsx, Entry в components/app-shell/shell.tsx и GenusImageryEntry. Оставить производные типы. A4 — только import type в components/ui/button.tsx.
6. **E2E.** В apps/web/e2e/geometry.spec.ts:63 проверять соответствие и наличие измерений перед сравнением, падать при пропуске, сохранить допуск 1 px. В navigation.spec.ts:133 типизировать пары локалей кортежами. В required.ts:12 сохранить асинхронный контракт Reporter и явный результат без переопределения статуса при обычном завершении. Пустой успешный запуск обязан стать ошибкой.
7. **T6 по месту.** Именовать регулярные выражения и строки pattern в API paleo/{routes,load,source-hash}.ts, web params.ts, shell.tsx и genus-imagery.test.ts. Сохранить экранирование, регистр, Date.parse и различия парсеров. Проверить даты с зоной и без, дробные секунды, версии, хеш, цифры и префикс локали. Дополнять профильные тесты рядом с кодом по пробелам покрытия.

## Risks / Trade-offs

Один change позволяет проверить общую базу сразу на всех потребителях. Деление по пакетам оставило бы промежуточные переопределения флагов. Изменения API и web проверять независимо после contracts. Повторить диагностику перед подключением базы и после сборки. Если понадобится изменение публичной модели или поведения, остановить соответствующую работу и вынести её на согласование.

Главные риски — скрытая потеря файлов при смене allowJs, утечка Bun, изменение состава переводов, покрытия научных полей или геометрии. Сравнить списки файлов и проекты редактора с G, отчёт локализации до и после, production-ресурсы и восемь исходных измерений B. При расхождении локализовать причину до приёмки. Откат выполнять по группам связанных правок с конфигурацией и lock, без отключения отдельных проверок в принятой базе.
