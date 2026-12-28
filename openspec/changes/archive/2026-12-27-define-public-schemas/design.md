# Design

## Context

Исходная точка — 990c929, чистая chore/code-conventions, [Quality](https://github.com/unk-pn/dinowiki/actions/runs/52088918910) прошёл на том же SHA. Активных changes до K не было. Основание — [план](../../../../docs/code-conventions-migration.md), §07, 12–14, 18 и архивы establish (решения 278–306 и 348–380), Audit (D1/D2), G (независимые проверки), B (состояния ошибок), T (точные optional), M (защита импортов).

В packages/contracts один index.ts без импортов, package.json объявляет только types как точку входа. Сейчас производственного пути от contracts обратно в приложения нет. В apps/api/paleo/routes.ts readLanguage повторяет набор из apps/web/src/i18n/routing.ts. В lib/paleo-api.ts readPaleoError вручную перечисляет коды, а getJson<T> возвращает response.json() без доказательства T. Это разные проблемы. Совпадение списков сегодня не гарантирует синхронного изменения завтра.

## Goals / Non-Goals

K делает контракт исполняемым и проверяет его совместимость. Сохраняем три change из очереди. Дополнительное разбиение K оставило бы параллельные определения типов и схем. P требует отдельного ревью открытых полей источника и разбора параметров. H меняет поведение клиента при повреждённом 200. Ни P, ни H здесь не создаются.

## Decisions

### Публичная поверхность K

Все пути ниже относительно packages/contracts. Сохранить все имена типов и смысл комментариев из index.ts. Явно экспортировать через него корневые схемы, два перечисления со схемами, язык по умолчанию и типы. Вложенные схемы нужны для проверки вложенного JSON, отдельный публичный импорт им пока не нужен.

| Модуль | Модели и экспортируемые значения | Где проходит граница |
| --- | --- | --- |
| constants.ts и language.ts | paleoLanguages, defaultPaleoLanguage, paleoLanguageSchema, PaleoLanguage | В constants.ts также paleoErrorCodes. Только литералы, без импорта Zod. API выбирает язык, routing определяет URL, форматирование и сообщения остаются в web. |
| requests.ts | LanguageQuery, ListGeneraQuery, GenusPathParams | Оставить интерфейсами. Первый задаёт необязательный lang, второй используется при сборке URL и описывает уже числовые параметры, третий типизирует Express params без импорта Express. Здесь нет общего разбора сырой строки. |
| genera.ts | listGeneraResponseSchema → ListGeneraResponse, genusDetailSchema → GenusDetail | routes.ts и public.ts формируют ответ. lib/paleo-api.ts → paleo-queries.ts → главная, каталог, страница рода, preview, record, genus-figure и genus-imagery используют соответствующие данные и ключи. |
| genera.ts, вложенные | TaxonomyNode, GenusPeriodSummary, AgeRangeMa, GenusSummary, GenusClassification, GenusSpecies, SpeciesPeriod, NumericRange, FindLocation, GenusReference | Вывести каждый тип из соответствующей схемы. Общая основа summary, detail расширяет её и уточняет classification с тем же parent. Не строить обратную ссылку от узла дерева к роду. |
| metadata.ts | paleoMetadataResponseSchema → PaleoMetadataResponse | routes.ts проецирует _metadata, getMetadata и фабрика Query читают публичную проекцию. source, license и языки обязательны. |
| vocabulary.ts | vocabularyResponseSchema → VocabularyResponse, VocabularyGroup | prepareLanguage формирует группы, public.ts читает regions, getVocabulary и фабрика Query получают весь словарь. |
| errors.ts | paleoErrorCodeSchema, paleoErrorResponseSchema → PaleoErrorCode, PaleoErrorResponse | sendError и handleError публикуют только code и message внутри error. HTTP-статус и PaleoHttpError принадлежат транспорту. |

Для списка требовать положительные безопасные целые page и pageSize (до 100 для pageSize), целые неотрицательные total и счётчики. Не приводить строки к числам. Для измерений принимать конечные числа, включая ноль и дроби. Сохранять обязательные nullable-поля, независимые границы SpeciesPeriod, null всей сводки ageRangeMa, пустые массивы и текстовые оговорки. Агрегация, сортировка, полнота переводов, проверка принадлежности канонического ключа и порядок интервалов остаются ответственностью API и независимых тестов. Не замыкать научные значения на текущем релизе.

Примеры проектируемых модулей (сокращённые фрагменты).

```ts
// constants.ts
export const paleoLanguages = ['en', 'ru'] as const;
export const defaultPaleoLanguage = 'en' satisfies (typeof paleoLanguages)[number];
export const paleoErrorCodes = ['bad_request', 'not_found', 'internal_error'] as const;

// errors.ts
import { z } from 'zod';

import { paleoErrorCodes } from './constants';

export const paleoErrorCodeSchema = z.enum(paleoErrorCodes);
export type PaleoErrorCode = z.infer<typeof paleoErrorCodeSchema>;
export const paleoErrorResponseSchema = z.strictObject({
  error: z.strictObject({ code: paleoErrorCodeSchema, message: z.string() }),
});
export type PaleoErrorResponse = z.infer<typeof paleoErrorResponseSchema>;
```

```ts
// Zod skips __proto__ when copying records and catchall keys. Reject it before parsing.
const dictionaryInput = z
  .unknown()
  .refine(
    (value) => value === null || typeof value !== 'object' || !Object.hasOwn(value, '__proto__'),
    'Unsupported dictionary key'
  );
const vocabularyGroupSchema = dictionaryInput.pipe(z.record(z.string(), z.string()));

const requiredGroups = {
  diet: vocabularyGroupSchema,
  locomotion: vocabularyGroupSchema,
  speciesStatus: vocabularyGroupSchema,
  epochs: vocabularyGroupSchema,
  stages: vocabularyGroupSchema,
  periodResolution: vocabularyGroupSchema,
  placement: vocabularyGroupSchema,
};
export const vocabularyResponseSchema = dictionaryInput.pipe(
  z.object(requiredGroups).catchall(vocabularyGroupSchema)
);

// Indexed access must reflect absent labels and groups even outside expression positions.
export type VocabularyGroup = Partial<z.infer<typeof vocabularyGroupSchema>>;
export type VocabularyResponse = Record<keyof typeof requiredGroups, VocabularyGroup> & {
  [group: string]: VocabularyGroup | undefined;
};
```

После уточнения требований обычные DTO используют z.strictObject на всех уровнях. Лишнее поле вызывает явный отказ. Наборы языков и кодов закрыты. Словари сохраняют все дополнительные группы со строковыми подписями. Zod 4.6.7 при копировании пропускает собственный ключ __proto__, поэтому его отклоняем до копирования. Согласованная строковая индексная сигнатура сохраняет keyof string | number и возможность отсутствия. Вариант Partial<Record<string, VocabularyGroup>> потерял бы number. Сырые ответы проверяются независимо.

Для metadata использовать `paleogeography: paleogeographySchema.exactOptional()`. Обычный optional расширил бы допустимые значения после T. Zod 4.6.7 уже есть транзитивно в bun.lock, объявить прямую зависимость contracts этой версии. [API Zod 4.6.7](https://github.com/colinhacks/zod/blob/v4.6.7/packages/docs/content/api.mdx). Вход извне всегда unknown. z.infer равнозначен z.output. В K нет преобразования строк запросов. Пример только для будущего P внутри API, после выделения одного значения из query:

```ts
const pageSchema = z.string().regex(/^[0-9]+$/).transform(Number).pipe(z.int().positive());
type PageInput = z.input<typeof pageSchema>;
type Page = z.output<typeof pageSchema>;
```

Не распространять этот разбор на восстановление URL в web. Отсутствие, повторы, предел pageSize и ответы 400 обрабатываются на границе запроса. Для ожидаемых отказов использовать safeParse, для проверяемых инвариантов в тестах parse.

### Что остаётся на сервере

| Владелец | Причина |
| --- | --- |
| apps/api/paleo/load.ts, date-time.ts, snapshot.ts | Ajv2020 компилирует официальную schema.json из @open-paleo/types и локальную JSON Schema метаданных перевода. Проверки даты, версии пакета и заморозка DeepReadonly относятся к файлам релиза. Повторять их в Zod или экспортировать OpenPaleoDataset нельзя. |
| catalog.ts, localization.ts, source-hash.ts, check.ts | EntityBySection, Catalog, пути, Translation, LocaleDocuments, CoverageField, Issue, статусы редактирования, хеши и диагностика обслуживают выбор текста и проверку источника. Существующие проверки полей и fallback остаются локальными. Публичный словарь содержит результат выбора. |
| public.ts и routes.ts | LocalizedGenus, исходные Genus/Location, Paleo, Map узлов и сводок, нормализация поиска, Express и исключения нужны для построения ответа. Сохранять явные DTO. Не запускать схему на каждом исходящем ответе. |
| apps/api/index.ts и routes.ts, этап P | health — простой литерал status ok без потребителя в web. Для clades/:id и stratigraphy/:id сейчас res.json(entity). Сначала инвентаризировать поля обеих локалей, закрепить совместимые публичные модели и явные проекции. Не экспортировать тип источника и не закреплять случайные поля схемой. Runtime-схема нужна при реальной проверке внешнего входа. |

В web остаются конфигурация origin, AbortSignal, Query, ошибки транспорта и состояния UI. В K заменить локальные списки языков и default в routes.ts и routing.ts, проверку принадлежности кода в readPaleoError выполнить через paleoErrorCodes.find. Не добавлять второй парсер. В H заменить весь ручной разбор ошибки общей схемой и передавать схему успеха каждому из четырёх методов. Единственная проверка перед записью в Query, без повторения при SSR-гидратации и рендере. Некорректный успех — PaleoContractError без автоматического повтора, при ошибке с не-JSON сохранить статус, при отмене сохранить отмену.

### Импорт и проверка стоимости

Добавить runtime exports для точки "." в package.json с types и import на index.ts. Проверить разрешение исходного TS в Bun, web и анализаторе зависимостей. Внутренние модули импортируют только соседние файлы, никогда собственный index.ts. Иначе цепочка index → errors → index замкнётся. Обе стороны зависят только от contracts. Проверить и type-only связи вручную, runtime-cycle их исключает.

Сравнить на одной машине и версиях production baseline 990c929, импорт только paleoLanguages и импорт работающей genusDetailSchema через публичный вход в отдельных чистых сборках с одинаковой точкой использования. Временно в изолированных копиях исключить удаление результата сборщиком. Записать состав модулей, клиентские байты и gzip общих и маршрутных чанков без двойного подсчёта, отдельно время холодного SSR и медиану/p95 30 прогретых запросов одной записи с локальным API. Отделить импорт от стоимости разбора фиксированного тела. Сохранить index.ts единственной точкой входа. Для sideEffects: false проверять отсутствие внешних эффектов на уровне модулей при изменении пакета.

## Risks / Trade-offs

- Удаление полей при разборе может скрыть утечку. Сначала проверять сырой статус и тело в routes.test.ts, затем отдельно сравнивать результат разбора с разрешённым JSON. Ввести синтетическую translation во вложенный объект и доказать отказ независимой проверки даже при успехе схемы.
- Вывод типов может изменить индексные сигнатуры и расширяемость interface. Сравнить потребителей и типовые пробы с исходной версией без постоянной копии интерфейсов. При несовместимости остановить принятие и вынести отличие на ревью.
- Добавить проверки схем в apps/api/paleo/*.test.ts для существующего Bun runner без глобальных типов Bun в contracts. Сохранить независимые проверки G, сверить примеры README, синхронно обновить §13.01 EN/RU только по факту. §13.02 остаётся целью H.
- При регрессии откатить изменения импортов, пакета, lockfile и типов вместе. Данных для обратной миграции нет.
