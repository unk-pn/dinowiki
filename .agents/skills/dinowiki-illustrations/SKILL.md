---
name: dinowiki-illustrations
description: Find, verify, and integrate licensed scientific life restorations into the DinoWiki catalog and genus page. Use when adding, replacing, or auditing artworks in the existing registry and their local WebP variants.
---

# DinoWiki Illustrations

One canonical genus → one primary artwork in the catalog and on the genus page in both RU and EN. Each artwork represents a **specific species**. A separate species illustration is keyed by the exact binomial and must never replace the primary genus illustration. If asked only to find images, stop after presenting candidates with sources. If asked to integrate them, complete the files, registry entry, and browser verification.

## 1. Inspect the existing implementation

- Work with the current branch and preserve the user's local changes. Read `AGENTS.md`, `apps/web/AGENTS.md`, `docs/en/code-conventions.md`, and the image requirements in `openspec/specs/dinosaur-catalog/spec.md`; account for applicable approved changes. Do not replace the local implementation with a prototype or an outdated `main`.
- Find the exact key in `apps/api/data/raw/open-paleo.json` → `genera` and a valid species name in `genera[genus].species[].name`. Do not modify the scientific snapshot to accommodate an image. Inspect the genusImagery and speciesImagery registries and the rights table in `apps/web/src/shared/lib/illustrations.ts`, the path construction in the adjacent `genus-imagery.ts` and `illustration-files.ts`, and existing files in `apps/web/public/genera/`. If paths have changed, locate them using `getGenusImagery`, `originalSha256`, and `variantWidths`.
- Do not overwrite an existing selected artwork when asked to fill gaps. Running the task again with the same original and a valid entry should make no changes. Distinguish a missing artwork from a missing file for an already registered artwork.

## 2. Find a life restoration and verify its rights before integration

1. Search Wikimedia Commons by the exact binomial (for example, `"<Genus species>" life restoration`), then by genus and artist name. Wikipedia, Openverse, and search thumbnails can help discover artwork but do not establish its provenance. The existing registry constructs a link to a **Commons file page**: do not put a museum or article URL in `sourceFile`.
2. Open the specific `File:` page. Verify the description, source, authorship, file history, and caption; they must establish which species is depicted. Examine the cited scientific basis, especially for disputed appearances. Do not infer the species from appearance, filename, or the fact that the database lists only one species for the genus. Do not label another species, a skeletal illustration, a cast photograph, or an AI-generated image as a life restoration. Prefer a clear, complete figure and unobtrusive background; ensure the figure remains legible at small sizes.
3. Check the **Licensing** section for the selected revision and all incorporated material. Record the required credit (the uploader is not necessarily the author), co-authors and required notices, artwork title, the exact license version and URL or the basis for Public Domain status. Confirm that redistribution and the intended processing are permitted. Current `rights` keys are **CC0** = CC0 1.0, **BY3** = CC BY 3.0, **BY4** = CC BY 4.0, **SA4** = CC BY-SA 4.0, **SA3** = CC BY-SA 3.0, and **PD** = verified Public Domain. For dual-licensed material, explicitly identify the permitted license selected. When ShareAlike applies to a derivative, comply for the image; do not change the project's code license.
4. Keep CC0 distinct from PD. Do not round license versions or map NC, ND, fair use, or unknown terms to the closest key. If information conflicts, authorship or species identity is unverified, or the existing model cannot accurately represent the licensing terms, **do not publish**. Find another file or explain the reason and retain the standard missing-illustration state. Do not expand the registry schema, UI, or rights policy as part of routine image additions.
5. Record the description page URL and its permanent revision, verification date, the specific version of the **media file itself** (URL/timestamp in the file history), credit, rights, and scientific caveats. Download that version's original bytes, not a thumbnail or screenshot. Preserve the original and the review evidence in the established editorial archive **outside the web deployment**. If the archive is unavailable, keep an accessible editorial copy outside `public` and state what still needs to be transferred; do not claim archival is complete. Do not invent revision fields in TypeScript.

## 3. Generate three local WebP variants

Always use the repository CLI for every new, replaced or regenerated illustration. Never convert by hand, use a separate encoder, or write a one-off conversion script. Run from the repository root after verifying the original and its rights.

```sh
# Primary genus work
bun run generate:illustration Achelousaurus "/path/to/archive/Achelousaurus_horneri.png"

# Separate species work
bun run generate:illustration "Spinosaurus mirabilis" "/path/to/archive/Spinosaurus_mirabilis.png"
```

- For a primary illustration supply the canonical genus. For a separate species illustration use the quoted full binomial as above or use the genus and append `--species "Spinosaurus mirabilis"`. Use only one species selector. Never supply just the epithet. The CLI validates the exact species within the specified genus in Open Paleo.
- Use the original file named exactly as on Commons without the File: prefix. Use the original bytes verified against the selected Commons media revision. The CLI cannot detect a renamed thumbnail or establish provenance.
- The CLI computes SHA-256 before processing, validates the genus against Open Paleo and generates three WebP variants directly from the same original in `apps/web/public/genera/`. It shares the sizing, naming and decoding rules with the project checks. Prefer sources at least 1280 px wide. Reject originals too small for three distinct sizes. Do not upscale, crop, flatten transparency, remove signatures or modify the input to work around an error.
- Read stdout as JSON. Confirm `genus`, review the three filenames in `files`, and copy the technical fields from `entry` into the registry. Verify `sourceFile` against Commons. For a separate work check that `registry` is `speciesImagery` and that `key` and `entry.species` both match the verified binomial. The filename prefix for this example is `spinosaurus-mirabilis-` followed by the same hash and width suffix as a genus work. For a primary work supply the verified species separately. Always supply the verified author, licence key and any bilingual notes. The command leaves the registry unchanged.
- For an isolated preview, append `--out-dir "/path/to/preview"` outside the repository. Run the same command without this option for integration. Identical files are reused. Investigate conflicting files before proceeding. Never delete existing assets just to make the command succeed. On failure check stderr, resolve the source or tool issue and rerun the CLI.
- Inspect all sizes for proportions, legibility, colour, transparent edges and complete framing, including artist marks and scale figures. Explain scale figures in the notes where needed. Keep the master outside public.

## 4. Register the artwork once

Use `genusImagery[genus]` for the primary catalog and genus work. Use `speciesImagery["Spinosaurus mirabilis"]` for a separate, explicitly requested species work. Keys are **case-sensitive**. If the primary work already depicts the requested species, `getSpeciesImagery` reuses it. Do not generate or register a duplicate. To replace the primary work use genus mode. When changing the depicted species, reconcile the two registries so no entry is shadowed. Follow the neighboring entries: `species`, `author`, `rights`, `sourceFile`, `originalSha256`, original `width` and `height`, actual `variantWidths`, and, where needed, `note: { ru, en }` for caveats and credit for modifications to the source. Ensure any additional required attribution is actually visible. For simple conversion, the interface already discloses resizing and WebP conversion. Do not invent descriptions, rights, or translations of artist names.

A routine addition changes **one registry entry and three WebP files**, not the API or JSX. The catalog (`features/catalog/catalog-results.tsx` under `apps/web/src/`) obtains artwork through `getGenusImagery`; the genus page uses the same lookup. `GenusImage` uses the two smaller variants for cards and all variants for detail/lightbox; `GenusFigure` displays credit, source, rights, processing, and notes in both normal and enlarged views. Use only these two registries. Do not add a separate request, manual imports or species pages. If a separate species view exists, verify that it uses the exact match and that other species do not inherit an unrelated artwork.

When replacing an artwork, a new original yields a new hash and filenames. Prepare the complete new set first; remove old variants only if nothing else uses them and replacement is within scope. If a different media type, a new data model, or a behavioral change is required, handle it separately under the OpenSpec rules rather than silently changing the architecture.

## 5. Verify and report

### Offline CI

Run `bun run check:illustrations` from the root. This is the same registry test included in `bun run check`. It shares the sharp development dependency with the generator. It needs no network, ImageMagick, or originals. It decodes every local WebP, checks species membership, attribution fields, SHA-256 syntax, filenames, actual dimensions, the three widths, and orphan files. Accept a one-pixel difference only when the two heights are the floor and ceiling of the exact proportional height. An integral result has only one valid value.

Only the existing Abydosaurus and Acrotholus file IDs have temporary smaller widths. Remove each exception from the test when a verified larger original replaces it. Never add another exception to make CI pass. A green local test cannot establish original bytes, species provenance, authorship, or licence validity.

### Editorial review outside CI

1. Save each media original at `<archive>/<sourceFile>`. Keep the Commons description revision, file history, and media metadata beside it. Check the original file against the SHA-1 supplied by Commons for that exact revision. Calculate SHA-256 from the same bytes. Never use a preview, even a 1280 px copy, as an original. On HTTP 429 stop fetching, respect Retry-After, and report missing files. Do not bypass Wikimedia limits.
2. Read the history through the selected revision, accounting for reverts. Check incorporated sources, changes to anatomy, colour, background, cropping and required notices. Preserve the requested credit on the card. Put relevant revision credits and scientific caveats in both languages in the figure note. If a binomial is absent or spelled differently, seek explicit author or primary-source evidence linking that work to the exact species. Record uncertainty. Never treat a search result or an article using the file as proof.
3. Maintain an external `review.json` object keyed by canonical genus for primary works or exact binomial for separate works. Keep these records distinct even for the same genus. Each record contains:
   - `page` (exact registry source URL), `revision` (https://commons.wikimedia.org/w/index.php?oldid=NUMBER), `media` (original upload URL without query parameters), `timestamp` (media revision in UTC), `commonsSha1` (lowercase hex), and `checkedAt` (ISO date).
   - `species` and `speciesEvidence` (specific supporting passage or citation), `author` (source credit), `credit` (displayed credit), `note` (the displayed en/ru notes if present), `license`, `licenseUrl` (null for PD), and `rightsEvidence` (terms, source, and any conditions or PD basis).
   - `approved` is false until the evidence, attribution, selected licence, exact original and visual comparison have been reviewed. Reset it on any artwork, media revision or credit change. Never derive approval automatically from registry data.
4. Run `bun run audit:illustrations /path/to/archive` with ImageMagick installed. For a limited review append genus keys or quoted binomials, for example `bun run audit:illustrations /path/to/archive Spinosaurus "Spinosaurus mirabilis"`. The command runs all local checks first, then compares records, hashes, original dimensions and transparency. Missing evidence, missing files, unapproved records and undersized originals fail the editorial audit. Inspect all three variants visually for framing, colours, transparency and notices. A script can compare recorded decisions but cannot make the editorial decision.
5. Keep existing works intact until complete verified replacements are ready. Report outstanding issues separately from CI failures. Keep originals, evidence and reports outside the deployment.

### Final checks

- **Tests:** Run `bun run check` and `bun run build` from the repository root. If specifications changed, also run `openspec validate --all --strict`.
- **Visitor flow:** Find the genus in `/ru/catalog` and `/en/catalog`, open the genus page from its card, enlarge the image using the keyboard, and close it with Escape. Check narrow and wide viewports in both themes: the full figure is visible, the `data-illustration` identifier matches, `currentSrc` points to an expected local variant in `srcset` (the actual selection depends on DPR and viewport width), and assets load. The card displays author and rights without a second nested link; the genus page and lightbox provide species, source, license, and processing information. Check a genus without an artwork and an assigned image that fails to load separately: these are distinct states, and layout geometry and navigation must remain intact.
- **Report:** For each genus or separate species, state added / already present / skipped and why; species → verified artwork and revision link → author and license → three actual widths and paths. Briefly list checks actually performed, anything still unverified, and the editorial copy's location. Prepare changes for normal review; do not publish or push to a remote repository without a request.
