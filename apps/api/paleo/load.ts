import type { OpenPaleoDataset } from '@open-paleo/types';
import typesPackage from '@open-paleo/types/package.json';
import openPaleoSchema from '@open-paleo/types/schema.json';
import Ajv2020 from 'ajv/dist/2020';
import { isDatasetDateTime } from './date-time';
import { localeSections, type LocaleSection } from './catalog';
import {
  createLocalization,
  isRecord,
  type LocaleDocuments,
} from './localization';
import { freezeSnapshot, type DeepReadonly } from './snapshot';

const datasetVersionPattern = '^\\d{4}\\.\\d{2}\\.\\d{2}(\\.\\d+)?$';
const schemaVersionPattern = '^\\d+\\.\\d+\\.\\d+$';
const ajv = new Ajv2020({
  allErrors: true,
  strict: false,
  ownProperties: true,
});
ajv.addFormat('date-time', {
  type: 'string',
  validate: isDatasetDateTime,
});
const validateDataset = ajv.compile<OpenPaleoDataset>(openPaleoSchema);

const datasetFile = new URL('../data/raw/open-paleo.json', import.meta.url);
const localeDirectory = new URL('../data/locales/ru/', import.meta.url);

const validateMetadata = ajv.compile<{
  source: {
    version: string;
    schemaVersion: string;
    attribution: string;
    license: string;
  };
}>({
  type: 'object',
  required: ['language', 'source', 'translation'],
  additionalProperties: false,
  properties: {
    language: { const: 'ru' },
    source: {
      type: 'object',
      required: ['version', 'schemaVersion', 'attribution', 'license'],
      additionalProperties: false,
      properties: {
        version: {
          type: 'string',
          pattern: datasetVersionPattern,
        },
        schemaVersion: { type: 'string', pattern: schemaVersionPattern },
        attribution: { type: 'string', minLength: 1 },
        license: { type: 'string', minLength: 1 },
      },
    },
    translation: {
      type: 'object',
      required: ['method', 'attribution', 'license'],
      additionalProperties: false,
      properties: {
        method: { enum: ['machine', 'human', 'mixed'] },
        attribution: { type: 'string', minLength: 1 },
        license: { type: 'string', minLength: 1 },
      },
    },
  },
});

function isGlossary(value: unknown) {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([english, russian]) =>
        english.trim() && typeof russian === 'string' && russian.trim()
    )
  );
}

export async function readDataset(): Promise<DeepReadonly<OpenPaleoDataset>> {
  const value: unknown = await Bun.file(datasetFile).json();
  if (!validateDataset(value)) {
    throw new Error(
      `Invalid Open Paleo dataset: ${ajv.errorsText(validateDataset.errors)}`
    );
  }
  if (value._metadata.schema_version !== typesPackage.version) {
    throw new Error(
      `Open Paleo schema ${value._metadata.schema_version} requires matching types (installed ${typesPackage.version}).`
    );
  }
  return freezeSnapshot(value);
}

export async function loadPaleo(directory = localeDirectory) {
  const dataset = await readDataset();
  const documents: LocaleDocuments = {};
  const unreadableSections = new Set<LocaleSection>();
  const fileIssues: ReturnType<typeof createLocalization>['issues'] = [];
  const warnings: string[] = [];
  const files = await Promise.all(
    ([...localeSections, 'metadata', 'glossary'] as const).map(async (name) => {
      try {
        const value: unknown = await Bun.file(
          new URL(`${name}.json`, directory)
        ).json();
        return { name, ok: true as const, value };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { name, ok: false as const, error: message };
      }
    })
  );

  for (const file of files) {
    const { name } = file;
    if (!file.ok) {
      fileIssues.push({
        kind: 'invalid-file',
        path: [name],
        message: file.error,
      });
      if (name !== 'metadata' && name !== 'glossary')
        unreadableSections.add(name);
      continue;
    }
    const { value } = file;
    if (name === 'metadata') {
      if (!validateMetadata(value)) {
        fileIssues.push({
          kind: 'invalid-file',
          path: [name],
          message: ajv.errorsText(validateMetadata.errors),
        });
      } else {
        const { version, schema_version, license, attribution } =
          dataset._metadata;
        if (value.source.version !== version) {
          warnings.push(
            `Localization was prepared against ${value.source.version}; loaded ${version}.`
          );
        }
        if (value.source.schemaVersion !== schema_version) {
          warnings.push(
            `Localization was prepared against schema ${value.source.schemaVersion}; loaded ${schema_version}.`
          );
        }
        if (
          value.source.license !== license ||
          value.source.attribution !== attribution
        ) {
          warnings.push(
            'Source attribution or license in metadata.json differs from the dataset.'
          );
        }
      }
    } else if (name === 'glossary') {
      if (!isGlossary(value)) {
        fileIssues.push({
          kind: 'invalid-file',
          path: [name],
          message: 'Expected an English-to-Russian glossary.',
        });
      }
    } else {
      documents[name] = value;
    }
  }

  const localization = createLocalization(
    dataset,
    documents,
    unreadableSections
  );
  return {
    ...localization,
    genusKeys: Object.freeze(Object.keys(dataset.genera).sort()),
    issues: [...fileIssues, ...localization.issues],
    warnings,
    metadata: dataset._metadata,
  };
}
