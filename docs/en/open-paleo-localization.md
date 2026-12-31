# Open Paleo localization

The upstream release is stored at `apps/api/data/raw/open-paleo.json`. The API uses Ajv 8 to validate it against the official JSON Schema Draft 2020-12 from `@open-paleo/types`. The package version must match `_metadata.schema_version`. After validation the code uses the official types, and `Translation` describes the Russian overlay. The source snapshot and returned entities use deep readonly types and are recursively frozen.

## Files and keys

| File in `apps/api/data/locales/` | Contents |
| --- | --- |
| `ru/genera.json` | Genera, their species, and specimens |
| `ru/clades.json`, `ru/stratigraphy.json` | Clades and stratigraphic units |
| `ru/vocabulary.json` | Display labels keyed by the original enum value, stage name, or region code |
| `ru/glossary.json` | English–Russian terminology for translators and editors |
| `ru/metadata.json` | Language, release and schema versions, translation method, and attribution and licensing for the source and translation |
| `entity-aliases.json` | Reserved for manually verified mappings between old and new keys. The file is empty and unused for key resolution in the MVP |

The root key of a record matches the Open Paleo dictionary key. Within a genus, each species is stored under its exact `Species.name` in `species`. Synonym and former-number arrays use the JSON strings of `[name, type]` and `[from_id, to_id]`, respectively. A notable specimen is keyed by the JSON string of its sorted set of catalog numbers. If no numbers are present, a `["nickname", name]` pair is allowed if it is unique within the genus. ICZN notes use the first available key in `case`, `petition`, and `ruling`. Ambiguous keys require manual review. External Open Paleo IDs can help find candidates when updating a release.

A dictionary leaf contains `text`, `sourceHash`, and `status`. The `sourceHash` is the SHA-256 digest of the UTF-8 source string, represented in lowercase hexadecimal. Compute it from the exact string bytes after parsing JSON. For `displayName`, use the record key as the source string. For `type_specimen.material` and `type_specimen.notes`, hash the result of `JSON.stringify([text, ids])`, where `ids` is the sorted list of unique catalog numbers. Other fields use `sourceHash(text)` from `apps/api/paleo/source-hash.ts`. For `diagnostic_features`, the hash also keys the individual entry. The API returns entries in source array order.

Allowed fields are listed in `apps/api/paleo/catalog.ts`. They include display names, descriptions, etymology, diagnoses, notes on disputed classifications and synonyms, text about localities and specimens, and notes on catalog number history and ICZN cases. Scientific names, bibliographies, taxonomy keys, codes, coordinates, and measurements come from the original release. Explanatory text within bibliographic entries stays with the original bibliography. Editors verify numbers and links embedded in translated prose.

## API responses and validation

The catalog at `GET /api/paleo/genera?lang=ru` and the detail endpoint at `GET /api/paleo/genera/:name?lang=ru` use the [public DinoWiki contracts](../../packages/contracts/README.md). Clades and stratigraphic units are available at `GET /api/paleo/:section/:id?lang=ru`, with `clades` or `stratigraphy` as the section. `GET /api/paleo/vocabulary?lang=ru` returns the display labels separately. The API defaults to `en` if no language is specified. The `displayName` falls back to the canonical name when there is no valid Russian name. `GET /api/paleo/metadata` returns dataset and schema versions, source and license information, supported languages, and the default language. Details of the paleogeographic model are included when present in the source export.

API errors have the form `{ "error": { "code": "...", "message": "..." } }`. An invalid request receives 400 (`bad_request`), an unknown route or entity receives 404 (`not_found`), and a server failure receives 500 (`internal_error`). Internal exception messages and stack traces are available in the server log.

Translations with `machine-translated` or `reviewed` status are served when their hash and structure are valid. Missing, invalid, stale, and rejected translations fall back to the original text at the field or diagnostic entry level. An unreadable locale file is recorded as an error while the remaining files continue to work. The API loads the data at startup. JSON changes take effect after a restart.

Run these commands from the repository root.

```sh
bun run check
bun run --cwd apps/api localization:validate
bun run --cwd apps/api localization:coverage
bun run --cwd apps/api localization:coverage --json
bun test apps/api/paleo
```

Validation exits with a nonzero status for stale translations, invalid structures, and keys that cannot be resolved in the source release. Coverage reports rejected and missing translations. Fields under a malformed branch receive `invalid-branch`, and fields from an unreadable file receive `invalid-file`. The summary reports these separately from `missing`, and the issue list identifies the filename or branch path. With `--json`, standard output contains a JSON report with the summary, field paths and statuses, issues, and warnings. The general `bun run check` command includes tests and localization validation. The pre-commit hook runs lint, formatting, and type checks through `bun run check:static`. Coverage counts existing, nonempty source fields with unambiguous keys. Stale diagnostic entries appear in the issue list, and their replacement wording in the source is counted as missing.

## Updating the release and working with the pilot

1. Obtain the new source JSON and a compatible version of `@open-paleo/types`. Replace the entire export file.
2. Run validation and generate the coverage report. Review changes against the fields and saved hashes.
3. Manually confirm mappings for renamed or moved taxa. Move a translation record only after verifying the entity's identity. Preserve translation history in Git.
4. Update translations and their hashes after checking them, then update the source version in `metadata.json`. Assign `reviewed` after editorial review.

The pilot covers 18 genera and 27 species. Tyrannosaurus, Spinosaurus, Therizinosaurus, Triceratops, Velociraptor, Diplodocus, Brachiosaurus, and Stegosaurus were added to the first ten genera. The catalog has 353 translated genus and species fields and 97 vocabulary labels, all marked `machine-translated`. Two locality fields, `Orcau-1` and `DNM 16`, retain their original labels. Stage names follow the Russian version of the international chart, and «Абдараинур» follows a publication by the Paleontological Institute of the Russian Academy of Sciences. These references support the terminology and names. Scientific claims in the translations come from Open Paleo. [International Commission on Stratigraphy](https://stratigraphy.org/supplementary#translations) · [Paleontological Institute of the Russian Academy of Sciences](https://www.paleo.ru/institute/scientific_work/progress/detail.php?ELEMENT_ID=14393)

Russian classification labels use established names for [Dinosauria, Ornithischia and Saurischia](https://cretaceous.ru/files/pub/collections/popular/arkhangelsky_ivanov2016_kaledoiscop_isch.pdf#page=31) and [Theropoda](https://old.bigenc.ru/biology/text/4675840). These display names support tree browsing and search without changing source ranks or relationships.
