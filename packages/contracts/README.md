# DinoWiki API contracts

Follow the [engineering conventions](../../docs/en/code-conventions.md) and [root checks](../../README.md#contributing).

Express and Next.js share the public Paleo request and response types from [`@dinowiki/contracts`](./index.ts). All successful requests and application errors use JSON.

| Method and path                   | Successful response         |
| --------------------------------- | --------------------------- |
| `GET /api/health`                 | `200 HealthResponse`        |
| `GET /api/paleo/genera`           | `200 ListGeneraResponse`    |
| `GET /api/paleo/genera/:name`     | `200 GenusDetail`           |
| `GET /api/paleo/metadata`         | `200 PaleoMetadataResponse` |
| `GET /api/paleo/vocabulary`       | `200 VocabularyResponse`    |
| `GET /api/paleo/clades/:id`       | `200 CladeResponse`         |
| `GET /api/paleo/stratigraphy/:id` | `200 StratigraphyResponse`  |

## Runtime contracts

Import types, constants and schemas from the package root only. The package has no
module side effects. Keep schema construction local and review the sideEffects
declaration before introducing any initialization with external effects.
Use type-only imports where no runtime value is needed. The language and error
constants have no validator dependency.

| Schema                                              | Unknown input policy                                                                                                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `healthResponseSchema`                              | Accept only `{"status":"ok"}`.                                                                                                                                        |
| `cladeResponseSchema`, `stratigraphyResponseSchema` | Reject extra fields at every level. Omit absent optional keys.                                                                                                        |
| `paleoLanguageSchema`, `paleoErrorCodeSchema`       | Accept only members of `paleoLanguages` and `paleoErrorCodes`.                                                                                                        |
| `listGeneraResponseSchema`, `genusDetailSchema`     | Reject extra fields at every object level, including nested species and references.                                                                                   |
| `paleoMetadataResponseSchema`                       | Reject extra fields including nested credits. Omit missing paleogeography. Explicit undefined and null are invalid.                                                   |
| `paleoErrorResponseSchema`                          | Reject extra envelope and error fields. HTTP status remains separate.                                                                                                 |
| `vocabularyResponseSchema`                          | Require the seven documented groups. Validate and preserve additional groups and labels. Reject an own `__proto__` key at either level because parsing would drop it. |

Coordinate additions to closed DTOs with consumers before deployment. No schema
silently removes extra fields. Input at a trust boundary is unknown. Use safeParse
for expected failures and parse for invariants. Test raw responses independently
before parsing. The web client validates the four consumed
success responses before returning them to Query or the document proxy. Only a
valid Paleo error envelope supplies a code. The HTTP status is always retained.

The public type of a dictionary allows missing lookups, including indexed type
access. Its JSON entries must still be strings. The public response derives its
required keys from the schema definition and retains a string index signature
so that keyof includes numeric keys. Request parameters remain static interfaces.
API query decoding, source validation and localization stay in the API.

## Language selection

Paleo requests accept one optional `lang` query parameter. Use `en` for English or `ru` for Russian. Omitting `lang` selects English. An empty, repeated, or unsupported value returns `400`. Metadata has the same body in both languages and advertises the supported languages and default.

Russian responses use an available, valid translation and fall back to the source text field by field. Use the same `genus` or taxonomy node `key` when switching languages. These keys refer to the current dataset and can change when a later release renames a taxon.

## Service health and reference records

`GET /api/health` returns `{"status":"ok"}`. It does not report dataset versions or localization diagnostics.

- `GET /api/paleo/clades/Abelisauridae?lang=en` returns the clade rank, taxonomy path, description and display name. Optional fields include identifiers, naming history, diagnoses, synonyms, dispute summary and references.
- `GET /api/paleo/stratigraphy/Aguja?lang=ru` returns the unit description, display name, period and references. Rank, informal status, parent, variants, lithology and dispute summary can be absent.

Use the canonical section key as `SectionPathParams.id` and encode it once as a path segment. These records retain their existing field names, including `type_genus`, `from_ma` and `to_ma`. Either age boundary can be absent. Bibliographic fields and alternate citations follow the [section schemas](sections.ts). Review additions to the source before publishing new fields.

## Genus catalog

`GET /api/paleo/genera?lang=ru&q=%D0%90%D0%B0%D1%80%D0%B4&page=1&pageSize=24`

- `q` matches a substring of the Latin name or the display name for the requested language. Comparison trims surrounding whitespace, normalizes to Unicode NFC, and ignores case. An empty search is equivalent to an omitted search.
- `page` defaults to 1 and `pageSize` defaults to 24. Both must be positive safe integers written in decimal digits. The maximum page size is 100. Repeated catalog parameters return `400`.
- Matching records are sorted by canonical genus key in ascending string order before pagination. `total` is the count of all matches. A request past the last page returns `200` with an empty `items` array and the matching total.

```json
{
  "items": [
    {
      "genus": "Aardonyx",
      "displayName": "Аардоникс",
      "diet": "herbivore",
      "speciesCount": 1,
      "period": {
        "epochKeys": ["Early Jurassic"],
        "stageKeys": ["Hettangian", "Sinemurian"],
        "ageRangeMa": { "fromMa": 201.4, "toMa": 192.9 },
        "datedSpeciesCount": 1,
        "resolutionKeys": [],
        "speciesStatusKeys": ["valid"]
      },
      "classification": {
        "parent": { "key": "Sauropodiformes", "displayName": "Sauropodiformes" }
      }
    }
  ],
  "page": 1,
  "pageSize": 24,
  "total": 1
}
```

### Period summary

- `speciesCount` counts all species records listed under the genus, including disputed and doubtful names. `speciesStatusKeys` lists the source statuses present in those records.
- `epochKeys` and `stageKeys` are distinct values from the species records, in order of first appearance. A species with epochs but no stages contributes its epochs. Empty arrays indicate missing labels.
- `ageRangeMa` spans the oldest and youngest bounds of complete, ordered species intervals. `datedSpeciesCount` reports how many records provide such intervals. An undated species or a single bound contributes no numeric interval. When the count is zero the range is `null`. Epoch and stage labels can still be present. The API uses the structured source fields for these values.
- The range summarizes reported age estimates for the records. It can span gaps and include estimates from disputed species. `resolutionKeys` lists explicit qualifications present anywhere in the species records. `unit` means the range describes the containing stratigraphic unit, `horizon` covers candidate beds, and `reworked` refers to an older source bed. An empty list means no qualification was recorded. The detail response preserves these qualifications per species.

## Genus detail

`GET /api/paleo/genera/Aardonyx?lang=ru`

Send the exact, case-sensitive `genus` key, percent-encoded as one URL segment. The response includes the summary fields plus description, etymology, locomotion, classification path, species and references. Use `displayName` as the localized label and `species[].name` for the scientific species name.

- `classification.parent.key` and each `classification.path[].key` identify nodes in the source tree. The path runs from the root to the parent clade in source order. Some ancestors, such as `Life`, are tree nodes with no standalone clade record. `placement` and `disputeSummary` carry the recorded classification qualifications when present.
- Species retain their own age bounds and status. Length ranges are in meters and mass ranges in kilograms. Either bound of a species age may be `null`. An age or size of zero, when provided by the source, is a value.
- A species' `location` describes its recorded find. It can supply the country and subdivision codes, region label, locality, lithostratigraphic group or formation, and a provenance note. Missing fields are `null`. The whole object is `null` when none of these fields are recorded.
- `references` contains the genus's bibliography in source order. Entries preserve the source ID and available citation fields, including DOI, ISBN or URL when recorded. A missing bibliography is an empty array.
- Optional prose and scalar facts use `null` when absent. Images are outside this contract.

This response replaces the former raw genus payload. The separate clade and stratigraphy routes retain their existing formats.

## Vocabulary

`GET /api/paleo/vocabulary?lang=ru`

The response maps group names to dictionaries of keys and display labels. The groups used by the genus contract are `diet`, `locomotion`, `speciesStatus`, `epochs`, `stages`, `periodResolution` and `placement`. Other existing groups continue to be available. A missing Russian label falls back to the English label. A label can differ from its key, as with a region keyed by its subdivision code. Use the key for comparison and as a display fallback if a label is absent.

The Russian response includes the following dictionary entry.

```json
{
  "diet": {
    "herbivore": "растительноядный"
  }
}
```

## Dataset metadata

`GET /api/paleo/metadata`

`version` identifies the loaded dataset release and `schemaVersion` its Open Paleo schema. `source` supplies the source name, URL, and attribution. `license` applies to the dataset. When present, `paleogeography` credits the model used for paleocoordinates and includes the model's own license. `supportedLanguages` and `defaultLanguage` describe the API's language selection.

## Paleo errors

| HTTP status | `error.code`     | When it occurs                                                                                   |
| ----------- | ---------------- | ------------------------------------------------------------------------------------------------ |
| `400`       | `bad_request`    | Invalid or repeated supported query parameter or malformed percent encoding in a route parameter |
| `404`       | `not_found`      | Unknown entity, section, or Paleo route                                                          |
| `500`       | `internal_error` | Unexpected error while handling the request                                                      |

```json
{
  "error": {
    "code": "not_found",
    "message": "Open Paleo record not found"
  }
}
```

Use the HTTP status and `error.code` for client logic. The human-readable `error.message` can vary. Internal exceptions and stack traces stay in server logs.

The [HTTP tests](../../apps/api/paleo/routes.test.ts) exercise these endpoints. The [localization guide](../../docs/en/open-paleo-localization.md) covers dataset updates and editorial validation.

## Genus exploration

- `GET /api/paleo/genera/Spinosaurus/context?lang=ru` returns GenusContext with per-species authorship, type status, local classification branches and dated stages. Optional `stage=Aptian` requests an additional known stage. Match species by scientific name.
- `GET /api/paleo/clades/Theropoda/children?lang=en&offset=0` returns Branch with up to eight immediate children. Continue with the returned next offset until null. Preview branches can contain nonconsecutive examples. Start expansion at zero and deduplicate by node key.

### Taxon search

`GET /api/paleo/taxa?lang=ru&q=Theropoda` returns a `TaxaResponse` with total genus and clade counts under Dinosauria and up to ten matching nodes. Each path includes both Dinosauria and the hit. Exact matches precede prefixes and substrings. Blank or repeated q and unsupported languages return 400.

- `GET /api/paleo/periods?lang=ru` returns PeriodsData. Interval IDs are stable across languages. Each genus maps interval IDs to counts of distinct species records with explicit epoch or stage links, propagated to ancestors. Editorial events carry separate source links.
