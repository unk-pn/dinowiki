import type { OpenPaleoDataset } from '@open-paleo/types';

import { type PaleoLanguage, paleoLanguages } from '@dinowiki/contracts';

import {
  type Catalog,
  catalogKey,
  type CatalogPath,
  createCatalog,
  type EntityBySection,
  type EntitySection,
  type LocaleSection,
  localeSections,
  type TargetPath,
} from './catalog';
import { type DeepReadonly, freezeSnapshot } from './snapshot';
import { isSourceHash } from './source-hash';

export type LocalizedEntity<S extends EntitySection> = DeepReadonly<
  EntityBySection[S] & { displayName: string }
>;

export const translationStatuses = ['machine-translated', 'reviewed', 'rejected'] as const;
export interface Translation {
  text: string;
  sourceHash: string;
  status: (typeof translationStatuses)[number];
}

export type LocaleDocuments = Partial<Record<LocaleSection, unknown>>;
type FieldStatus =
  | 'missing'
  | 'stale'
  | 'invalid'
  | 'invalid-branch'
  | 'invalid-file'
  | 'rejected'
  | 'machine-translated'
  | 'reviewed';
interface CoverageField {
  path: CatalogPath;
  status: FieldStatus;
}
interface Issue {
  kind: 'invalid' | 'invalid-branch' | 'invalid-file' | 'stale' | 'orphaned';
  path: string[];
  message: string;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readTranslation(value: unknown): Translation | undefined {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    !Object.hasOwn(value, 'text') ||
    !Object.hasOwn(value, 'status') ||
    !Object.hasOwn(value, 'sourceHash') ||
    typeof value.text !== 'string' ||
    !value.text.trim() ||
    typeof value.sourceHash !== 'string' ||
    !isSourceHash(value.sourceHash)
  )
    return undefined;

  const status = translationStatuses.find((candidate) => candidate === value.status);
  if (!status) return undefined;
  return { text: value.text, sourceHash: value.sourceHash, status };
}

function setText(record: Record<string, unknown>, path: TargetPath, source: string, text: string) {
  function ownValue(value: unknown, key: string | number): unknown {
    if (typeof key === 'number' && Array.isArray(value) && Object.hasOwn(value, key)) {
      return value[key];
    }
    if (typeof key === 'string' && isRecord(value) && Object.hasOwn(value, key)) {
      return value[key];
    }
    return undefined;
  }

  const key = path.at(-1);
  const parent = path.slice(0, -1).reduce<unknown>(ownValue, record);
  if (key !== undefined && ownValue(parent, key) === source) {
    if (typeof key === 'number' && Array.isArray(parent)) {
      parent[key] = text;
      return;
    }
    if (typeof key === 'string' && isRecord(parent)) {
      parent[key] = text;
      return;
    }
  }
  throw new Error(`Invalid translation target ${JSON.stringify(path)}`);
}

function readTranslations(catalog: Catalog, documents: LocaleDocuments) {
  const prefixes = new Set<string>();
  for (const { path } of catalog.fields.values()) {
    for (let count = 1; count < path.length; count++) {
      prefixes.add(catalogKey(path.slice(0, count)));
    }
  }

  const invalidBranches = new Set<string>();
  const issues: Issue[] = [];
  const statuses = new Map<string, FieldStatus>();
  const accepted = new Map<string, string>();

  function visit(path: string[], value: unknown) {
    const key = catalogKey(path);
    const field = catalog.fields.get(key);
    if (field) {
      const translation = readTranslation(value);
      if (!translation) {
        statuses.set(key, 'invalid');
        issues.push({
          kind: 'invalid',
          path,
          message: 'Expected text, SHA-256 sourceHash, and a valid status.',
        });
      } else if (translation.sourceHash !== field.hash) {
        statuses.set(key, 'stale');
        issues.push({
          kind: 'stale',
          path,
          message: 'The original field has changed.',
        });
      } else {
        statuses.set(key, translation.status);
        if (translation.status !== 'rejected') accepted.set(key, translation.text);
      }
      return;
    }

    if (!prefixes.has(key) && path.length > 1) {
      const itemHash = path.at(-1);
      const isOldDiagnostic =
        isSourceHash(itemHash) && catalog.diagnosticLists.has(catalogKey(path.slice(0, -1)));
      issues.push({
        kind: isOldDiagnostic ? 'stale' : 'orphaned',
        path,
        message: isOldDiagnostic
          ? 'The original diagnostic item has changed or been removed.'
          : 'Unknown source key or disallowed field.',
      });
      return;
    }

    if (!isRecord(value) || (path.length > 1 && Object.keys(value).length === 0)) {
      invalidBranches.add(key);
      issues.push({
        kind: 'invalid-branch',
        path,
        message: 'Expected a translation dictionary.',
      });
      return;
    }

    for (const [part, entry] of Object.entries(value)) visit([...path, part], entry);
  }

  for (const section of localeSections) {
    if (Object.hasOwn(documents, section)) visit([section], documents[section]);
  }
  return { issues, statuses, accepted, invalidBranches };
}

export function createLocalization(
  dataset: DeepReadonly<OpenPaleoDataset>,
  documents: LocaleDocuments,
  unreadableSections: ReadonlySet<LocaleSection> = new Set()
) {
  const catalog = createCatalog(dataset);
  const { issues, statuses, accepted, invalidBranches } = readTranslations(catalog, documents);
  const patches = new Map<string, { target: TargetPath; source: string; text: string }[]>();
  const vocabulary = {
    en: new Map<string, Map<string, string>>(),
    ru: new Map<string, Map<string, string>>(),
  };
  const coverage = {
    genera: new Map<string, CoverageField>(),
    clades: new Map<string, CoverageField>(),
    stratigraphy: new Map<string, CoverageField>(),
    vocabulary: new Map<string, CoverageField>(),
  };

  for (const [key, field] of catalog.fields) {
    const { path } = field;
    const [section, id, label] = path;
    let status = statuses.get(key);
    if (!status) {
      status = unreadableSections.has(section) ? 'invalid-file' : 'missing';
      for (let length = 1; length < path.length; length++) {
        if (invalidBranches.has(catalogKey(path.slice(0, length)))) {
          status = 'invalid-branch';
          break;
        }
      }
    }
    coverage[section].set(key, { path, status });
    const text = accepted.get(key);
    if (section === 'vocabulary' && label !== undefined) {
      for (const language of paleoLanguages) {
        const groups = vocabulary[language];
        const terms = groups.get(id) ?? new Map<string, string>();
        if (!groups.has(id)) groups.set(id, terms);
        terms.set(label, language === 'ru' ? (text ?? field.source) : field.source);
      }
    } else if (text !== undefined) {
      const entityKey = catalogKey([section, id]);
      const changes = patches.get(entityKey) ?? [];
      if (!patches.has(entityKey)) patches.set(entityKey, changes);
      for (const target of field.targets) changes.push({ target, source: field.source, text });
    }
  }

  function getEntity<Section extends EntitySection>(
    section: Section,
    id: string,
    language: PaleoLanguage
  ): LocalizedEntity<Section> | undefined;
  function getEntity(section: EntitySection, id: string, language: PaleoLanguage) {
    const entities = dataset[section];
    if (!entities || !Object.hasOwn(entities, id)) return undefined;
    const entity = entities[id];
    if (!entity) return undefined;

    const changes = language === 'ru' ? patches.get(catalogKey([section, id])) : undefined;
    const result = Object.assign(changes ? structuredClone(entity) : { ...entity }, {
      displayName: id,
    });
    for (const { target, source, text } of changes ?? []) setText(result, target, source, text);
    return freezeSnapshot(result);
  }

  function getVocabulary(language: PaleoLanguage) {
    return Object.fromEntries(
      Array.from(vocabulary[language], ([group, terms]) => [group, Object.fromEntries(terms)])
    );
  }

  return { getEntity, getVocabulary, issues, coverage };
}
