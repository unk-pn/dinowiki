# Design

## Context

Исходная точка 3c683ca, chore/code-conventions. Основание — [Audit D2 и T5](../archive/2026-12-26-audit-code-conventions/audit.md), [проверка K](../archive/2026-12-27-define-public-schemas/verification.md), §§ 07.05, 14.01–02. Локально поднят createPaleoRouter(loadPaleo()) на случайном порту loopback. Для всех 187 клад и 551 единицы в en и ru статус 200 и текст тела совпали с JSON.stringify результата getEntity, всего 1476/1476. Состав вложенных полей проверен по всему снимку. Это измерение текущей выдачи, не доказательство потребности внешних клиентов.

### Маршруты и модели до и после P

Префикс кроме health — /api/paleo. Все строки обозначают GET. Для успешного ответа статус 200.

| Путь | Сейчас | После P и параметры |
| --- | --- | --- |
| /api/health | литерал в apps/api/index.ts | HealthResponse, без параметров |
| /genera | prepareLanguage → toGenusSummary → фильтр и срез | ListGeneraResponse K, разобранный ListGeneraQuery |
| /genera/:name | кеш сводки и toGenusDetail | GenusDetail K, GenusPathParams и LanguageQuery |
| /metadata | явный выбор из _metadata | PaleoMetadataResponse K, LanguageQuery, сохранить условный paleogeography |
| /vocabulary | словари языка и семь обязательных групп | VocabularyResponse K, LanguageQuery, оставить treeNodes, regions и другие строковые группы |
| /clades/:id | getEntity → res.json(entity) | CladeResponse, SectionPathParams и LanguageQuery |
| /stratigraphy/:id | тот же обработчик | StratigraphyResponse, те же параметры |
| ошибки Paleo | sendError, handleError и fallback роутера | PaleoErrorResponse K, 400 bad_request, 404 not_found, 500 internal_error |

apps/api/test-server.ts содержит /ready и искусственный 503 предзагрузки для E2E. В публичный API они не входят. В web найдены потребители списка, рода, metadata и vocabulary. Для трёх новых моделей потребителей в web не обнаружено. Создание новых клиентов не требуется.

load.ts проверяет снимок Ajv2020 и замораживает его. Локальные файлы проверяются отдельно. catalog.ts собирает пути и хеши, localization.ts применяет только принятые патчи к копии, добавляет displayName с исходным id и замораживает результат. routes.ts подготавливает сводки en/ru и словари, public.ts формирует род. Приватными остаются дерево целиком, служебная _metadata, targets, coverage, issues, warnings, sourceHash и редакционный статус. На двух справочниках не выявлено передачи служебных данных локализации. Риск состоит в автоматической публикации расширений источника.

Отдельно воспроизведено на Aardonyx. Обычный путь отдаёт 11 верхних ключей GenusDetail. Сегмент %67enera минует статический маршрут, декодируется в динамическом и проходит entitySections, где есть genera. Видны в том числе appearance, pronunciation и paleoenvironment. Это подтверждённое расхождение с DTO, без утверждения о секретности научных полей.

## Goals / Non-Goals

Закрыть D2 и T5. Сохранить публичные типы, локали и всё текущее содержимое штатных ответов. Единственное предлагаемое исключение описано в proposal. Не менять снимок, переводы, UI, зависимости, Ajv или web-foundation. Не вызывать схемы ответов в рабочем HTTP-коде. H отвечает за проверку до Query.

## Decisions

### Минимум и совместимость

Для простого чтения достаточно displayName и description, для положения клады нужны rank и taxonomy, для возраста единицы нужен period. При наличии dispute исключение оговорки исказит смысл. Такой сокращённый вариант потерял бы ссылки и другие уже выдаваемые значения. Поэтому минимум P определён как объединение реально выданных полей без добавления новых. Сохраняем snake_case и отсутствие ключа. Не добавляем id из URL и не подставляем null. Знак ? отмечает допустимое отсутствие согласно модели источника.

| Где | Поля и обоснование |
| --- | --- |
| Health | status подтверждает доступность процесса единственным значением ok |
| Обе секции | displayName даёт подпись, description даёт описание, dispute?.summary сохраняет спорность |
| Clade | rank задаёт ранг, taxonomy сохраняет упорядоченный путь, type_genus? связывает с типовым родом |
| Clade | identifiers? содержит source? для пространства имён и id? для внешней записи |
| Clade | authors? и described? дают авторство и год, erected_in? указывает работу о введении названия, described_in? — источник описания |
| Clade | diagnostic_features? сохраняет признаки, synonyms? содержит name для поиска названия, type для характера связи и reason? для обоснования |
| Stratigraphy | rank? задаёт уровень, informal? отмечает неформальный статус, parent? связывает с вышестоящей единицей, variants? сохраняет варианты названия, lithology? описывает породу |
| Stratigraphy | period содержит name? для эпох, stage? для ярусов, from_ma? и to_ma? для независимых численных границ. resolution не встречается в этих записях, добавление потребует ревью |
| references? у клад, references у единиц | id для связи, authors?, year?, title? для цитирования, notes? для контекста и оговорок |
| Каждая ссылка | journal?, book?, series? идентифицируют издание, publisher? издателя, thesis? вид диссертации, school? учреждение |
| Каждая ссылка | volume?, issue?, pages?, article_number? находят том, выпуск, страницы и статью. doi?, isbn?, url? сохраняют идентификаторы публикации, книги и адрес |
| also_cited_as? в ссылке | author?, year?, title? сохраняют альтернативные формы авторства, датировки и названия |

Не переиспользовать GenusReference и SpeciesPeriod для секций. У них иные ключи, обязательность и null. Совпадающие вложенные схемы ссылок и dispute определить по одному разу для двух секций. Закрыть объекты рекурсивно, для необязательных свойств применять exactOptional по образцу K. Числа не округлять. Не копировать открытые индексные сигнатуры источника.

### Изменения по файлам

В packages/contracts добавить health.ts, sections.ts, экспортировать через index.ts также cladeResponseSchema и stratigraphyResponseSchema. В requests.ts добавить interface SectionPathParams с id: string для фиксированных путей. В README.md обновить таблицу, примеры EN/RU и политику дополнительных ключей. Пример health.ts по образцу K

```ts
import { z } from 'zod';

export const healthResponseSchema = z.strictObject({ status: z.literal('ok') });
export type HealthResponse = z.infer<typeof healthResponseSchema>;
```

В apps/api/index.ts типизировать литерал через satisfies HealthResponse. Проверять реальный маршрут запущенного приложения либо вынести регистрацию в общий для теста и запуска модуль без listen. В paleo/routes.ts оставить статический маршрут рода с его текущим поведением регистра. В динамическом после проверки языка разобрать section отдельно от id, использовать точное сравнение с декодированными именами. Для genera вызвать тот же обработчик выдачи по имени после отдельного согласования. Сохранить успешный %63lades, исключить повторное декодирование и расширение списка секций вслед за catalog.ts.

В paleo/public.ts или соседнем public-sections.ts проецировать отдельно каждую ветку после сужения section. Копировать только перечисленные свойства, включая элементы массивов. Пример вложенного преобразования

```ts
function toDispute(dispute: { readonly summary: string }) {
  return { summary: dispute.summary };
}
```

Для полной функции вход брать из серверного LocalizedEntity<S>, выход явно аннотировать общим DTO. Не использовать spread исходной записи. Копирование готовой GenusSummary и открытых групп словаря допустимо.

В paleo/localization.ts объединить повторяющуюся форму getEntity и LocalizedGenus из public.ts

```ts
export type LocalizedEntity<S extends EntitySection> =
  DeepReadonly<EntityBySection[S] & { displayName: string }>;
```

Заменить повторения 'en' | 'ru' на PaleoLanguage. Сохранить отдельные модели Translation и метаданных файлов. В source-hash.ts вернуть boolean для проверки формата. Вместо isTranslation вернуть Translation | undefined после проверки трёх собственных ключей, непустого текста, формата хеша и выбора статуса из translationStatuses. Сохранить исходный текст без trim при записи, различать invalid, stale и rejected.

В routes.ts отделить чтение unknown от отправки ошибок и поиска. Результат успешного разбора списка можно типизировать Required<ListGeneraQuery> с q по умолчанию пустой строкой. Для остальных использовать Required<LanguageQuery>. Сохранить порядок ошибок lang → пагинация → q, цифры до Number, безопасное положительное целое, 01 допустимо, значения по умолчанию 1/24, предел размера 100, игнорирование посторонних параметров. Поиск trim/NFC/lowercase до среза. Не аннотировать сырой req.query как разобранный.

Граф импортов без обратного ребра. index приложения → routes → public и localization → catalog → source-hash, snapshot. load → localization, routes использует load только как тип. Оба приложения → корень contracts → локальные схемы → Zod и константы. Новые модули пакета не импортируют собственный index, приложения, Ajv или @open-paleo/types. Новые DTO в API импортируются только как типы. Циклов в просмотренных цепочках нет.

## Risks / Trade-offs

- Тип TypeScript не удаляет лишние ключи. Нужны независимые проверки тела до схем, включая вложенные поля. Сравнение с полной записью пригодно только как разовый baseline текущего релиза.
- Порядок свойств источника может различаться. Сравнивать байты отдельно от глубокого равенства JSON, фиксировать каждое расхождение. Любую потерю значения или изменение формы вернуть на ревью.
- Внешние клиенты обходного пути неизвестны. Возврат 404 тоже меняет поведение и ломает успешное чтение. Рекомендуется 200 с обычным DTO. До решения не начинать Apply.
- При обновлении снимка новые ключи проходят отдельное ревью. Откат изменений кода и контрактов совместный, без миграции данных. Не возвращать обход проекции без отдельного решения.
