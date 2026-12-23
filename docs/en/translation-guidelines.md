# Open Paleo translation guidelines for DinoWiki

The [localization guide](open-paleo-localization.md) explains how translated fields are mapped to the source. The [Russian glossary](../../apps/api/data/locales/ru/glossary.json) records terminology. These guidelines apply to every new batch, including genus and species descriptions, diagnoses, specimen information, notes, and vocabulary labels.

## Source fields and related records

1. Before translating, record the export version and exact field path. Read nearby genus and species fields, especially those covering type material, disputed classification, and locality. Use them to resolve pronouns, terminology, and context.
2. Translate the claims in the current field. Related fields and publications can clarify wording. Adding information from them requires a separate editorial decision. For example, the diagnosis of *Stegosaurus* may give the number of plate rows, while the etymology only needs the translation «парасагиттальные ряды» for “parasagittal rows”.
3. Preserve Latin taxon names, ranks, authors, and citation years. Check which name each action refers to. In the note about *Stegotitanus*, the quotation marks surround the proposed genus name, and *Stegosaurus ungulatus* identifies the species to which it refers.
4. Preserve specimen, quarry, and Commission decision numbers, including meaningful spaces and punctuation. Retain locality identifiers such as `Orcau-1` and `DNM 16` as written. Check Russian renderings of uncommon place names against maps or specialist literature. The original spelling may appear in parentheses at first mention. Use `displayName` for a widely accepted Russian genus name. For uncommon names, verify academic usage and maintain the link to the Latin key.

## Numbers and certainty

- Distinguish measurements, calculations, and estimates. Translate `Estimated at 8 meters` as «длину тела оценивают примерно в 8 м» and `estimated at 14 to 15 meters` as «оценочная длина тела составляет от 14 до 15 м». Name the method when an estimate depends on it. Scotty's estimated mass of 8.87 t was calculated from femur circumference.
- Preserve values, comparison signs, the order of terms in ratios, and original units. In Russian prose, use a decimal comma, a space before units and percent signs, and dashes for ranges. Feet, yards, and miles may be written out. In size ratios, verify which quantity is the numerator and along which axis it was measured.
- Translate `putative` as «предполагаемый», `likely` as «вероятно», `reported` as «сообщалось» or «по данным авторов», and `if present` as «если имелся» or «если присутствует». Preserve the scope of each qualification, for example whether it applies to the species, locality, horizon, provenance of the material, or cause of death.
- Distinguish observations from interpretations. «На кости есть повреждения» describes the find. «Их истолковали как следы укуса» reports the authors' explanation. Usually translate `died` as «умерла» or «умер» if the cause of death is unspecified.
- Preserve historical and bibliographic attribution. If studies place a taxon differently, name the authors and give each result. A comparison with the “most recent” study should refer to the studies covered in the release.

## Anatomy and geology

- First establish whether the text describes a bone, soft tissue, an impression, or a reconstructed structure. In a bone list, translate `ungual phalanx` as «когтевая фаланга». On a skull, translate `external naris` as «наружное носовое отверстие». Translate `fleshy nostril` as «ноздря в мягких тканях».
- Preserve side, direction, and the anatomical structure. Translate `hip` as «тазовая область» when describing an area of integument. In the ilium, translate `pubic peduncle` as «лобковый отросток подвздошной кости». Specify which fossa forms a depression and which plate bounds it. Group limb bones, shoulder girdle bones, ribs, and gastralia separately in lists.
- Distinguish natural articulation, associated finds, and mere proximity. Translate `articulated` as «в естественном сочленении». In a description of a joint find, `associated` may be translated as «найден вместе с». If the source leaves it unclear which of two bones a fragment adhered to, preserve that uncertainty.
- The current locale uses «спинной позвонок» and «спинное ребро» for `dorsal vertebra` and `dorsal rib`. When `dorsal` describes a direction, use «дорсальный» as appropriate. For `basioccipital` and `basisphenoid`, use «основная затылочная кость» and «основная клиновидная кость». Preserve the distinction between bone compactness, osteosclerosis, and pachyostosis. [Practical vertebrate zootomy](https://djvu.online/file/NcV3ywFXEfwsf). [Amson et al. on bone tissue changes](https://pmc.ncbi.nlm.nih.gov/articles/PMC3973278/).
- Use «век» for an interval of time, as in «в кампанском веке позднего мела». Use «ярус» for a chronostratigraphic unit, as in «кампанский ярус». Check «кимериджский» against the Russian ICS chart. For sections outside Russia, translate `formation` as «формация», `group` as «группа», and `bed` as «слой». Follow local nomenclature for `member`. Preserve the version of the chart or geochronological estimate when the source specifies one. [Russian ICS chart](https://stratigraphy.org/ICSchart/ChronostratChart2017-02Russian.pdf).

## Nomenclature and source disputes

- Distinguish a taxon from its name. Translate `nomen dubium` as «сомнительное название» and `nomen nudum` as «голое название». The Latin term may appear in parentheses at first use. Translate the historical term `cotype` as «котип» in the context of the cited author. Verify the specimen's status under the Code before substituting «синтип» or «паратип». [ICZN Article 73](https://code.iczn.org/types-in-the-species-group/article-73-name-bearing-types-fixed-in-the-original-publication-holotypes-and-syntypes/).
- If a source claim is doubtful, check the original and the primary publication again. Record the exact English text, field path, export version, reference, confidence, and proposed wording in the [source issue log](open-paleo-source-issues.md). In the locale, preserve the current release's claim and attribute it explicitly if needed. When a new export corrects the English field, review the translation and recompute its hash according to the project rules.

## Reviewing a batch

1. Read each Russian field on its own and then compare it with the English. Check grammatical agreement and references to bones, specimens, and names. Split long sentences if attribution is difficult to follow.
2. Verify numbers, units, identifiers, links, and inequality signs. Check bone lists for completeness and verify negation and degrees of certainty. Compare repeated fields such as `description` and `type_specimen.material`.
3. Check that editing just the Russian text did not change the key or `sourceHash`. For a new or updated source field, follow the hashing scheme in the technical guide. Retain `machine-translated` after machine translation and machine review. A human editor assigns `reviewed` after checking the translation.
4. From the repository root, run `bun run --filter api localization:validate` and `bun run --filter api localization:coverage`. Fix mapping and structural errors within the batch. Check meaning separately from automated validation.
