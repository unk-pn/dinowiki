# Design

## Context

Ветка chore/code-conventions, исходный HEAD 2e8b12f, дерево до Propose чистое. [План H](../../../../docs/code-conventions-migration.md), [§12–13](../../../../docs/en/code-conventions.md), архивы [K](../2026-12-27-define-public-schemas/verification.md) и [P](../2026-12-27-align-paleo-responses/verification.md). Действующие code-conventions задают критерий ревью, paleo-api описывает производителя, web-foundation уже регулирует повторы и SSR. Delta относится к потребителю.

Аудит apps/web выявил один прикладной fetch в src/lib/paleo-api.ts. Все строки используют GET, Accept application/json, no-store и lang. Изображения, навигация Next и тестовые перехваты не читают DTO Paleo. Health, clades и stratigraphy в web не запрашиваются.

| Путь | paleoApi → paleoQueries | Экспорт @dinowiki/contracts | Где вызывается |
| --- | --- | --- | --- |
| /api/paleo/genera | listGenera → genera | listGeneraResponseSchema | catalog/page.tsx prefetchQuery, Catalog useQuery. Ключ включает q, page, pageSize по наличию |
| /api/paleo/genera/:name | getGenus → genus | genusDetailSchema | Главная prefetchQuery и DinoPreview, страница рода fetchQuery и GenusRecord, отдельно proxy для GET/HEAD документа с request.signal |
| /api/paleo/metadata | getMetadata → metadata | paleoMetadataResponseSchema | Фабрика и тесты, текущего экрана нет |
| /api/paleo/vocabulary | getVocabulary → vocabulary | vocabularyResponseSchema | Фабрика и тесты, текущего экрана нет |
| Любой из четырёх при !ok | PaleoHttpError | paleoErrorResponseSchema | Статус берётся из Response |

getJson<T> отдаёт response.json() без проверки. Тесты paleo-queries.test.ts ожидают SyntaxError, проверяют статус, изоляцию и отмену, но не исключают структурно неверный успех. Воспроизведение D1 описано в verification.md.

## Goals / Non-Goals

Закрыть D1 в одном месте, сохранить сигнатуры методов и контракт ошибок интерфейса. Не добавлять слой репозитория, обработчики новых маршрутов, собственные схемы, изменение API, повторный разбор кеша, новую политику свежести или редизайн.

## Decisions

### Граница HTTP

Оставить приватный getJson. Передавать обязательную схему, выводить тип из успешной ветви safeParse. По уточнению владельца при согласовании используем type-only импорт Zod и z.infer. В apps/web добавлена devDependency zod 4.6.7 той же версии, что в contracts. Runtime-схемы поступают только из contracts. Сокращённая сигнатура и ветка успешного разбора из [реализации](../../../../apps/web/src/lib/paleo-api.ts) приведены ниже.

```ts
import type { z } from 'zod';

async function getJson<Output>(
  path: string,
  params: ListGeneraQuery & { lang: PaleoLanguage },
  schema: z.ZodType<Output>,
  signal?: AbortSignal
): Promise<z.infer<typeof schema>> {
  // URL, fetch, cancellation, JSON decoding and HTTP errors omitted.
  const result = schema.safeParse(body);
  if (!result.success) throw new PaleoContractError('schema');
  return result.data;
}
```

getJson читает тело через text и JSON.parse, чтобы пустой ответ отличался от JSON null в Bun. При !response.ok статус имеет приоритет над ошибкой декодирования. Не указывать тип результата при вызове. Сохранить получение origin, кодирование сегмента один раз, URLSearchParams и настройки fetch.

```ts
getMetadata(lang: PaleoLanguage, signal?: AbortSignal) {
  return getJson('/api/paleo/metadata', { lang }, paleoMetadataResponseSchema, signal);
},
getVocabulary(lang: PaleoLanguage, signal?: AbortSignal): Promise<VocabularyResponse> {
  return getJson('/api/paleo/vocabulary', { lang }, vocabularyResponseSchema, signal);
},
```

Явный публичный результат словаря сохраняет возможность отсутствия ключа при индексном доступе согласно K. Проверить совместимость выводимых типов всех методов при компиляции. Использовать только именованные импорты корня contracts. Проверка в select оставила бы сырой ответ в кеше, а проверка в компонентах пропустила бы proxy и SSR.

### Ошибки и повторы

| Событие | Результат HTTP-клиента | Автоповторы в браузере |
| --- | --- | --- |
| Некорректный origin | PaleoConfigurationError | 0 |
| Сбой fetch или чтения успешного потока с TypeError | Передать исключение транспорта | 1 |
| Успех с SyntaxError, включая пустое тело | PaleoContractError с reason json | 0 |
| JSON не проходит safeParse | PaleoContractError с reason schema | 0 |
| HTTP 400 / 404 | PaleoHttpError со статусом и распознанным кодом при наличии | 0 |
| HTTP 500 и остальные 5xx | Та же ошибка даже для HTML или пустого тела | 1 |
| Отмена Query | Исходная причина сигнала, Query восстанавливает состояние | 0 |

PaleoContractError наследует Error, содержит только безопасное фиксированное сообщение и reason. Не прикреплять сырой ответ, ZodError, issues или cause. Не перехватывать всю операцию как ошибку JSON. Проверять сигнал перед чтением и после ожидания, включая ветви отказа fetch и чтения. При !ok сохранить резервный путь для непрочитанного тела после исключения отмены. Отдельный AbortError пропускать без преобразования. Синхронный safeParse не прерывается посередине.

Заменить ручной readPaleoError одним safeParse в PaleoHttpError. **Решение для согласования** — сегодня лишний ключ допускается при известных code и message. Строгая схема K оставляет в этом случае только статус. Это исключает ложное решение об отсутствии рода по неконтрактному телу. Нормальные ответы P сохраняют поведение. Не очищать объект перед проверкой. В UI использовать только текущие ключи переводов по коду и общий fallback.

### Ответственность Query

Оставить query-client.ts без изменения. На сервере retry false, в браузере failureCount < 1 только для 5xx или TypeError. Обе причины PaleoContractError исключены по типу. Существующее ограничение — произвольный TypeError тоже может вызвать один повтор. Не расширять catch и не менять глобальную политику в H. [Retry](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-retries.md) и [SSR](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/ssr.md) сверены через Context7.

paleo-queries.ts передаёт signal. Query управляет ключами, отменой, состоянием ошибки, обновлением и кешем. Возможна запись со статусом error без data. При сбое обновления сохранить предыдущие data и dataUpdatedAt. Для нового ключа каталога проверить отдельно удержание прошлой выдачи в UI. Не записывать её под новым ключом.

Сохранить изолированный серверный клиент, браузерный singleton, staleTime 15 минут и gcTime Infinity / 1 час. Неуспешный prefetchQuery не передаёт данные через dehydrate. На странице рода catch вокруг fetchQuery вызывает notFound только для 404 not_found. Proxy пропускает прочие ошибки дальше. Запрос proxy, SSR и первая клиентская загрузка после неудачной предзагрузки — отдельные запросы. Каждый проверяется один раз. Гидратация свежего успеха не запускает разбор или запрос.

### Файлы

- Изменить apps/web/src/lib/paleo-api.ts и paleo-queries.test.ts, apps/web/e2e/data.spec.ts. При необходимости расширить apps/web/src/app/[locale]/dino-preview.test.tsx и (public)/catalog/test-utils.tsx для проверок состояний.
- Проверить без плановых правок src/lib/{query-client,paleo-queries}.ts, src/proxy.ts, src/app/providers.tsx, страницы и компоненты из таблицы, сообщения EN/RU.
- После проверки обновить packages/contracts/README.md (устаревшее замечание о web), apps/web/README.md, docs/{en,ru}/technical-debt.md, docs/code-conventions-migration.md и verification.md. Нормативные правила уже согласованы в обоих языках.

## Risks / Trade-offs

Импорт ошибок в общий QueryClient может распространить Zod на все страницы. В контроле K одна схема рода добавила 31 433 байта gzip к исходной сборке. Это ориентир, эффект H предстоит измерить. Проверить граф чанков, включая неиспользуемые схемы, до решения о разделении модулей. Динамический импорт может добавить ожидание первого ответа. Разбор создаёт копии объектов, а прямой переход может потребовать двух разборов разных ответов. Измерить по verification.md. Добавления к закрытым DTO требуют координации версий. При регрессии откатить изменения web вместе с зависимыми ожиданиями тестов, сохранив K и P.
