import type {
  Genus,
  Location,
  OpenPaleoDataset,
  Period,
  Species,
  Synonym,
  TreeNode,
  TypeSpecimen,
} from '@open-paleo/types';
import type { DeepReadonly } from './snapshot';
import { sourceHash, specimenSourceHash } from './source-hash';

export const entitySections = ['genera', 'clades', 'stratigraphy'] as const;
export type EntitySection = (typeof entitySections)[number];
export type EntityBySection = {
  [Section in EntitySection]: NonNullable<OpenPaleoDataset[Section]>[string];
};
export const localeSections = [...entitySections, 'vocabulary'] as const;
export type LocaleSection = (typeof localeSections)[number];
export type CatalogPath = readonly [LocaleSection, string, ...string[]];
export type TargetPath = readonly (string | number)[];

interface Field {
  path: CatalogPath;
  source: string;
  hash: string;
  targets: TargetPath[];
}

export interface Catalog {
  fields: Map<string, Field>;
  diagnosticLists: Set<string>;
}

export function catalogKey(path: readonly string[]): string {
  return JSON.stringify(path);
}

type AddField = (
  path: CatalogPath,
  target: TargetPath,
  text: string | undefined,
  hash?: string
) => void;

function uniqueEntries<T>(
  entries: readonly T[] | undefined,
  identify: (entry: T) => string | undefined
) {
  const keys = (entries ?? []).map(identify);
  const counts = new Map<string, number>();
  for (const key of keys) {
    if (key !== undefined) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return (entries ?? []).flatMap((entry, index) => {
    const key = keys[index];
    return key !== undefined && counts.get(key) === 1
      ? [{ entry, index, key }]
      : [];
  });
}

function collectSynonyms(
  synonyms: DeepReadonly<Synonym[]> | undefined,
  path: CatalogPath,
  target: TargetPath,
  add: AddField
) {
  for (const { entry, index, key } of uniqueEntries(synonyms, (synonym) =>
    catalogKey([synonym.name, synonym.type])
  )) {
    add(
      [...path, 'synonyms', key, 'reason'],
      [...target, 'synonyms', index, 'reason'],
      entry.reason
    );
  }
}

function collectFormerIds(
  formerIds: DeepReadonly<TypeSpecimen['former_ids']>,
  path: CatalogPath,
  target: TargetPath,
  add: AddField
) {
  for (const { entry, index, key } of uniqueEntries(formerIds, (id) =>
    catalogKey([id.from_id, id.to_id])
  )) {
    add(
      [...path, 'former_ids', key, 'notes'],
      [...target, 'former_ids', index, 'notes'],
      entry.notes
    );
  }
}

export function createCatalog(
  dataset: DeepReadonly<OpenPaleoDataset>
): Catalog {
  const fields: Catalog['fields'] = new Map();
  const diagnosticLists: Catalog['diagnosticLists'] = new Set();

  const add: AddField = (path, target, text, hash) => {
    if (!text?.trim()) return;
    const key = catalogKey(path);
    const previous = fields.get(key);
    if (previous) {
      if (target.length) previous.targets.push(target);
    } else {
      fields.set(key, {
        path,
        source: text,
        hash: hash ?? sourceHash(text),
        targets: [target],
      });
    }
  };

  function collectDiagnostics(
    list: DeepReadonly<Genus['diagnostic_features']>,
    path: CatalogPath,
    target: TargetPath
  ) {
    if (!list) return;
    diagnosticLists.add(catalogKey([...path, 'diagnostic_features']));
    for (const [index, text] of list.entries()) {
      const hash = sourceHash(text);
      add(
        [...path, 'diagnostic_features', hash],
        [...target, 'diagnostic_features', index],
        text,
        hash
      );
    }
  }

  function label(group: string, key: string | undefined, text = key) {
    if (key !== undefined) add(['vocabulary', group, key], [], text);
  }

  function labels(group: string, values: readonly string[] | undefined) {
    for (const value of values ?? []) label(group, value);
  }

  function collectPeriod(period: DeepReadonly<Period>) {
    labels('epochs', period.name);
    labels('stages', period.stage);
    label('periodResolution', period.resolution);
  }

  function collectLocation(location: DeepReadonly<Location>) {
    if (location.region)
      label('regions', location.region_code, location.region);
    label('locationPart', location.part);
  }

  function collectSpecies(
    species: DeepReadonly<Species>,
    path: CatalogPath,
    target: TargetPath
  ) {
    for (const field of ['description', 'etymology'] as const) {
      add([...path, field], [...target, field], species[field]);
    }
    collectDiagnostics(species.diagnostic_features, path, target);
    collectSynonyms(species.synonyms, path, target, add);
    label('speciesStatus', species.status);
    label('completeness', species.completeness);
    collectPeriod(species.period);

    if (species.location) {
      collectLocation(species.location);
      for (const field of ['locality', 'notes'] as const) {
        add(
          [...path, 'location', field],
          [...target, 'location', field],
          species.location[field]
        );
      }
    }

    const specimen = species.type_specimen;
    if (specimen) {
      label('specimenType', specimen.specimen_type);
      label('specimenStatus', specimen.status);
      label('completeness', specimen.completeness);
      for (const field of ['material', 'notes'] as const) {
        const text = specimen[field];
        if (text !== undefined) {
          add(
            [...path, 'type_specimen', field],
            [...target, 'type_specimen', field],
            text,
            specimenSourceHash(text, specimen.specimen_id ?? [])
          );
        }
      }
      collectFormerIds(
        specimen.former_ids,
        [...path, 'type_specimen'],
        [...target, 'type_specimen'],
        add
      );
    }
  }

  function collectGenus(genus: DeepReadonly<Genus>, path: CatalogPath) {
    add([...path, 'etymology'], ['etymology'], genus.etymology);
    collectDiagnostics(genus.diagnostic_features, path, []);
    collectSynonyms(genus.synonyms, path, [], add);
    label('diet', genus.diet);
    label('locomotion', genus.locomotion);
    label('placement', genus.placement);
    labels('paleoenvironment', genus.paleoenvironment);
    label('integument', genus.appearance?.integument);
    label('integumentEvidence', genus.appearance?.evidence);
    labels('appearanceFeatures', genus.appearance?.features);

    for (const { entry, index, key } of uniqueEntries(
      genus.species,
      (species) => species.name
    )) {
      collectSpecies(entry, [...path, 'species', key], ['species', index]);
    }

    for (const specimen of genus.notable_specimens ?? []) {
      label('specimenCategory', specimen.category);
      label('specimenStatus', specimen.status);
    }
    for (const { entry, index, key } of uniqueEntries(
      genus.notable_specimens,
      (specimen) => {
        if (specimen.specimen_id?.length)
          return catalogKey([...new Set(specimen.specimen_id)].sort());
        return specimen.nickname
          ? catalogKey(['nickname', specimen.nickname])
          : undefined;
      }
    )) {
      const entryPath: CatalogPath = [...path, 'notable_specimens', key];
      const target = ['notable_specimens', index];
      add(
        [...entryPath, 'significance'],
        [...target, 'significance'],
        entry.significance
      );
      collectFormerIds(entry.former_ids, entryPath, target, add);
    }

    for (const item of genus.iczn_cases ?? []) {
      label('icznCaseType', item.type);
      label('icznCaseStatus', item.status);
    }
    for (const { entry, index, key } of uniqueEntries(
      genus.iczn_cases,
      (item) => item.case ?? item.petition ?? item.ruling
    )) {
      add(
        [...path, 'iczn_cases', key, 'notes'],
        ['iczn_cases', index, 'notes'],
        entry.notes
      );
    }
  }

  function collectTree(tree: DeepReadonly<TreeNode>) {
    for (const [name, children] of Object.entries(tree)) {
      if (!Object.hasOwn(dataset.clades, name)) label('treeNodes', name);
      collectTree(children);
    }
  }

  collectTree(dataset.tree);
  for (const [stage, age] of Object.entries(dataset.timescale?.stages ?? {})) {
    label('stages', stage);
    label('epochs', age.period);
  }

  for (const section of entitySections) {
    const entities: Readonly<
      Record<string, DeepReadonly<EntityBySection[EntitySection]>>
    > = dataset[section] ?? {};
    for (const [id, entity] of Object.entries(entities)) {
      const path: CatalogPath = [section, id];
      add([...path, 'displayName'], ['displayName'], id);
      add([...path, 'description'], ['description'], entity.description);
      add(
        [...path, 'dispute', 'summary'],
        ['dispute', 'summary'],
        entity.dispute?.summary
      );
    }
  }

  for (const [id, genus] of Object.entries(dataset.genera)) {
    collectGenus(genus, ['genera', id]);
  }
  for (const [id, clade] of Object.entries(dataset.clades)) {
    const path: CatalogPath = ['clades', id];
    collectDiagnostics(clade.diagnostic_features, path, []);
    collectSynonyms(clade.synonyms, path, [], add);
    label('cladeRank', clade.rank);
  }
  for (const [id, unit] of Object.entries(dataset.stratigraphy ?? {})) {
    add(['stratigraphy', id, 'lithology'], ['lithology'], unit.lithology);
    label('stratigraphyRank', unit.rank);
    collectPeriod(unit.period);
  }
  return { fields, diagnosticLists };
}
