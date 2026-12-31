import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import Ajv from 'ajv';
import express from 'express';

import {
  branchSchema,
  cladeResponseSchema,
  defaultPaleoLanguage,
  genusContextSchema,
  type GenusDetail,
  genusDetailSchema,
  healthResponseSchema,
  type ListGeneraResponse,
  listGeneraResponseSchema,
  paleoErrorCodes,
  paleoErrorResponseSchema,
  paleoLanguages,
  type PaleoMetadataResponse,
  paleoMetadataResponseSchema,
  periodsSchema,
  stratigraphyResponseSchema,
  taxaSchema,
  type VocabularyResponse,
  vocabularyResponseSchema,
} from '@dinowiki/contracts';

import { registerHealth } from '../health';
import { catalogKey } from './catalog';
import { isDatasetDateTime } from './date-time';
import { loadPaleo } from './load';
import { createLocalization } from './localization';
import { toGenusSummary } from './public';
import { createPaleoRouter } from './routes';
import { isSourceHash, sourceHash } from './source-hash';

async function startServer(paleo: Awaited<ReturnType<typeof loadPaleo>>) {
  const app = express();
  registerHealth(app);
  app.use('/api/paleo', createPaleoRouter(paleo));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Expected an HTTP address');
  }
  return {
    health() {
      return fetch(`http://127.0.0.1:${address.port}/api/health`);
    },
    request(path: string) {
      return fetch(`http://127.0.0.1:${address.port}/api/paleo${path}`);
    },
    close() {
      return new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    },
  };
}

let api: Awaited<ReturnType<typeof startServer>>;

beforeAll(async () => {
  const paleo = await loadPaleo();
  api = await startServer({
    ...paleo,
    getEntity(section, id, language) {
      if (id === 'TestReadFailure') throw new Error('private stack details');
      return paleo.getEntity(section, id, language);
    },
  });
});

afterAll(async () => {
  await api?.close();
});

const ajv = new Ajv();
const text = { type: 'string' };
const number = { type: 'number' };
function nullable(schema: object) {
  return { anyOf: [schema, { type: 'null' }] };
}
function array(items: object) {
  return { type: 'array', items };
}
function record(properties: Record<string, object>) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}
const maybeText = nullable(text);
const names = array(text);
const node = record({ key: text, displayName: text });
const bounds = nullable(record({ min: number, max: number }));
const summaryFields = {
  genus: text,
  displayName: text,
  diet: maybeText,
  speciesCount: number,
  classification: record({ parent: node }),
  period: record({
    epochKeys: names,
    stageKeys: names,
    ageRangeMa: nullable(record({ fromMa: number, toMa: number })),
    datedSpeciesCount: number,
    resolutionKeys: names,
    speciesStatusKeys: names,
  }),
};
const listSchema = record({
  items: array(record(summaryFields)),
  page: number,
  pageSize: number,
  total: number,
});
const detailSchema = record({
  ...summaryFields,
  description: text,
  etymology: maybeText,
  locomotion: maybeText,
  classification: record({
    parent: node,
    path: array(node),
    placement: maybeText,
    disputeSummary: maybeText,
  }),
  species: array(
    record({
      name: text,
      status: text,
      lengthM: bounds,
      massKg: bounds,
      period: record({
        epochKeys: names,
        stageKeys: names,
        fromMa: nullable(number),
        toMa: nullable(number),
        resolution: maybeText,
      }),
      location: nullable(
        record({
          countryCode: maybeText,
          regionCode: maybeText,
          regionName: maybeText,
          locality: maybeText,
          group: maybeText,
          formation: maybeText,
          notes: maybeText,
        })
      ),
    })
  ),
  references: array(
    record({
      id: text,
      title: maybeText,
      authors: maybeText,
      year: nullable(number),
      journal: maybeText,
      book: maybeText,
      volume: maybeText,
      issue: maybeText,
      pages: maybeText,
      doi: maybeText,
      isbn: maybeText,
      url: maybeText,
    })
  ),
});
const language = { enum: ['en', 'ru'] };
const metadataFields = {
  version: text,
  schemaVersion: text,
  source: record({ name: text, url: text, attribution: text }),
  license: text,
  supportedLanguages: array(language),
  defaultLanguage: language,
};
const metadataSchema = {
  ...record(metadataFields),
  properties: {
    ...metadataFields,
    paleogeography: record({ model: text, citation: text, license: text }),
  },
};
const vocabularySchema = {
  type: 'object',
  required: [
    'diet',
    'locomotion',
    'speciesStatus',
    'epochs',
    'stages',
    'periodResolution',
    'placement',
  ],
  additionalProperties: { type: 'object', additionalProperties: text },
};

interface ResponseContract<T> {
  parse(value: unknown): T;
}

function reader<T>(schema: object, contract: ResponseContract<T>) {
  const validate = ajv.compile<T>(schema);
  return async function read(response: Response, status: number) {
    const value = await json(response, status);
    if (!validate(value)) throw new Error(ajv.errorsText(validate.errors));
    expect(contract.parse(value)).toEqual(value);
    return value;
  };
}
const readList = reader<ListGeneraResponse>(listSchema, listGeneraResponseSchema);
const readDetail = reader<GenusDetail>(detailSchema, genusDetailSchema);
const readVocabulary = reader<VocabularyResponse>(vocabularySchema, vocabularyResponseSchema);
const readMetadata = reader<PaleoMetadataResponse>(metadataSchema, paleoMetadataResponseSchema);
async function json(response: Response, status: number): Promise<unknown> {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toStartWith('application/json');
  const body: unknown = await response.json();
  expectPublic(body);
  if (status >= 400) expect(body).toEqual(paleoErrorResponseSchema.parse(body));
  return body;
}

test('rejects missing, nested invalid and private response fields', async () => {
  const good = await readList(await api.request('/genera?pageSize=1'), 200);
  for (const invalid of [
    {},
    { ...good, items: [{ ...good.items[0], period: null }] },
    { ...good, items: [{ ...good.items[0], translation: 'private' }] },
  ]) {
    await expect(readList(Response.json(invalid), 200)).rejects.toThrow();
  }
});

const privateKeys = ['sourceHash', 'translation', 'coverage', 'issues', 'warnings', 'glossary'];
function expectPublic(value: unknown) {
  if (value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (privateKeys.includes(key)) throw new Error(`Exposed editorial key: ${key}`);
    expectPublic(child);
  }
}

test('serves genus detail in both languages with stable classification and species keys', async () => {
  const english = await readDetail(await api.request('/genera/Aardonyx'), 200);
  const russian = await readDetail(await api.request('/genera/Aardonyx?lang=ru'), 200);
  expect(english).toEqual(await readDetail(await api.request('/genera/Aardonyx?lang=en'), 200));
  expect(english.displayName).toBe('Aardonyx');
  expect(russian.displayName).toBe('Аардоникс');
  expect(russian.description).not.toBe(english.description);
  expect(russian.etymology).not.toBe(english.etymology);
  expect(russian.genus).toBe('Aardonyx');
  expect(russian.classification.parent).toEqual({
    key: 'Sauropodiformes',
    displayName: 'Sauropodiformes',
  });
  const path = russian.classification.path.map(({ key }) => key);
  expect(path).toEqual(english.classification.path.map(({ key }) => key));
  expect(path[0]).toBe('Life');
  expect(path).toContain('Dinosauria');
  expect(path.at(-1)).toBe(russian.classification.parent.key);
  expect(russian.classification.disputeSummary).toBeNull();
  expect(russian.species).toEqual(
    english.species.map((species) => ({
      ...species,
      location: species.location
        ? {
            ...species.location,
            regionName: 'Фри-Стейт',
            locality: "Карьер Марка (Marc's Quarry), ферма Спион-Коп 932",
          }
        : null,
    }))
  );
  expect(russian.species[0]).toMatchObject({
    name: 'Aardonyx celestae',
    status: 'valid',
    period: {
      epochKeys: ['Early Jurassic'],
      stageKeys: ['Hettangian', 'Sinemurian'],
      fromMa: 201.4,
      toMa: 192.9,
      resolution: null,
    },
    lengthM: { min: 8, max: 8 },
    massKg: null,
    location: { countryCode: 'ZA', regionCode: 'ZA-FS', formation: 'Elliot' },
  });
  expect(russian.references[0]).toMatchObject({
    id: 'yates2010b',
    year: 2010,
    doi: '10.1098/rspb.2009.1440',
    url: null,
  });
  expect(russian.references).toEqual(english.references);
  expect(russian).not.toHaveProperty('diagnostic_features');
  expect(russian.species[0]).not.toHaveProperty('type_specimen');
  expectPublic(english);
  expectPublic(russian);
});

test('searches by Latin and selected display name before paging', async () => {
  const list = (query: string) => api.request(`/genera?${query}`).then((res) => readList(res, 200));
  const russian = await list(`lang=ru&q=${encodeURIComponent('  ААРД  ')}`);
  expect(russian).toEqual(await list('lang=ru&q=aArD'));
  expect(russian).toEqual({
    items: [
      {
        genus: 'Aardonyx',
        displayName: 'Аардоникс',
        diet: 'herbivore',
        speciesCount: 1,
        period: {
          epochKeys: ['Early Jurassic'],
          stageKeys: ['Hettangian', 'Sinemurian'],
          ageRangeMa: { fromMa: 201.4, toMa: 192.9 },
          datedSpeciesCount: 1,
          resolutionKeys: [],
          speciesStatusKeys: ['valid'],
        },
        classification: {
          parent: { key: 'Sauropodiformes', displayName: 'Sauropodiformes' },
        },
      },
    ],
    page: 1,
    pageSize: 24,
    total: 1,
  });
  expect(await list('lang=ru&q=aArD&page=2')).toEqual({
    ...russian,
    items: [],
    page: 2,
  });
  expect(await list(`lang=en&q=${encodeURIComponent('Аард')}`)).toMatchObject({
    items: [],
    total: 0,
  });
  expect(await list('lang=ru&q=achillesaurus')).toMatchObject({
    items: [{ genus: 'Achillesaurus', displayName: 'Achillesaurus' }],
    total: 1,
  });
});

test('paginates in canonical order across languages', async () => {
  const list = (query: string) => api.request(`/genera?${query}`).then((res) => readList(res, 200));
  const defaults = await list('');
  expect(defaults).toMatchObject({ page: 1, pageSize: 24 });
  expect(defaults.items).toHaveLength(24);
  expect(await list('page=01&other=x&q=')).toEqual(defaults);
  expect(await list('q=%20%20')).toEqual(defaults);
  const pageOne = await list('pageSize=2');
  const pageTwo = await list('lang=ru&page=2&pageSize=2');
  expect(pageTwo.total).toBe(pageOne.total);
  expect(pageOne.total).toBe(defaults.total);
  const keys = [...pageOne.items, ...pageTwo.items].map(({ genus }) => genus);
  expect(keys).toEqual(defaults.items.slice(0, 4).map(({ genus }) => genus));
  expect(keys).toEqual(['Aardonyx', 'Abdarainurus', 'Abditosaurus', 'Abelisaurus']);
  const last = await list(`page=${defaults.total}&pageSize=1`);
  expect(last.items).toHaveLength(1);
  expect(await list('page=9007199254740991&pageSize=100')).toMatchObject({
    items: [],
    total: defaults.total,
  });
});

test('aggregates recorded periods while preserving caveats and missing values', async () => {
  const multi = await readDetail(await api.request('/genera/Dicraeosaurus'), 200);
  expect(multi.speciesCount).toBe(2);
  expect(multi.period).toEqual({
    epochKeys: ['Late Jurassic', 'Early Cretaceous'],
    stageKeys: ['Kimmeridgian', 'Tithonian', 'Berriasian'],
    ageRangeMa: { fromMa: 154.8, toMa: 137.05 },
    datedSpeciesCount: 2,
    resolutionKeys: ['unit'],
    speciesStatusKeys: ['valid'],
  });
  expect(multi.species.map(({ period }) => period.resolution)).toEqual([null, 'unit']);

  const undated = await readDetail(await api.request('/genera/Apatodon'), 200);
  expect(undated).toMatchObject({
    speciesCount: 1,
    diet: null,
    locomotion: null,
    period: {
      epochKeys: ['Early Jurassic', 'Middle Jurassic', 'Late Jurassic', 'Early Cretaceous'],
      stageKeys: [],
      ageRangeMa: null,
      datedSpeciesCount: 0,
      resolutionKeys: [],
      speciesStatusKeys: ['nomen dubium'],
    },
    species: [
      {
        period: { fromMa: null, toMa: null },
        massKg: null,
        lengthM: null,
        location: {
          countryCode: 'US',
          regionCode: null,
          regionName: null,
          formation: null,
        },
      },
    ],
  });
});

test('uses complete intervals when a genus contains a one-sided or undated record', () => {
  const species = {
    name: 'Example one',
    status: 'valid',
    erected_in: 'ref1',
    period: {
      name: ['Early Jurassic'],
      stage: ['Hettangian', 'Sinemurian'],
      from_ma: 201.4,
      to_ma: 192.9,
    },
  } satisfies Parameters<typeof toGenusSummary>[1]['species'][number];
  const genus = {
    genus: 'Example',
    displayName: 'Example',
    parent: 'Life',
    taxonomy: ['Life'],
    description: 'Fixture',
    references: [{ id: 'ref1', title: 'Example' }],
    species: [
      species,
      {
        ...species,
        status: 'disputed',
        period: { from_ma: 250, stage: ['Hettangian'], resolution: 'horizon' },
      },
      { ...species, period: {} },
    ],
  } satisfies Parameters<typeof toGenusSummary>[1];
  function getNode(key: string) {
    return { key, displayName: key };
  }
  const summary = toGenusSummary('Example', genus, getNode);
  for (const period of [{ from_ma: 1 }, { to_ma: 0 }, {}]) {
    expect(
      toGenusSummary('Example', { ...genus, species: [{ ...species, period }] }, getNode).period
        .ageRangeMa
    ).toBeNull();
  }
  expect(
    toGenusSummary(
      'Example',
      { ...genus, species: [{ ...species, period: { from_ma: 1, to_ma: 0 } }] },
      getNode
    ).period.ageRangeMa
  ).toEqual({ fromMa: 1, toMa: 0 });
  expect(summary.speciesCount).toBe(3);
  expect(summary.period).toEqual({
    epochKeys: ['Early Jurassic'],
    stageKeys: ['Hettangian', 'Sinemurian'],
    ageRangeMa: { fromMa: 201.4, toMa: 192.9 },
    datedSpeciesCount: 1,
    resolutionKeys: ['horizon'],
    speciesStatusKeys: ['valid', 'disputed'],
  });
});

test('falls back to English both within a translated record and for untranslated entities', async () => {
  const path = '/genera/Abydosaurus';
  const original = await readDetail(await api.request(path), 200);
  const localized = await readDetail(await api.request(`${path}?lang=ru`), 200);
  expect(localized.displayName).toBe('Абидозавр');
  expect(localized.species[0]?.location?.locality).toBe('DNM 16');
  expect(localized.species[0]?.location?.notes).not.toBe(original.species[0]?.location?.notes);

  const untranslated = await readDetail(await api.request('/genera/Achillesaurus'), 200);
  expect(await json(await api.request('/genera/Achillesaurus?lang=ru'), 200)).toMatchObject({
    displayName: 'Achillesaurus',
    description: untranslated.description,
    etymology: untranslated.etymology,
    species: [{ location: { regionCode: 'AR-R', regionName: 'Рио-Негро' } }],
  });
  for (const entityPath of ['/clades/Abelisauridae', '/stratigraphy/Aguja']) {
    expect(await json(await api.request(`${entityPath}?lang=ru`), 200)).toEqual(
      await json(await api.request(entityPath), 200)
    );
  }
});

test('serves vocabulary labels with fallback and public source metadata', async () => {
  const english = await readVocabulary(await api.request('/vocabulary?lang=en'), 200);
  const russian = await readVocabulary(await api.request('/vocabulary?lang=ru'), 200);
  expect(english.diet?.herbivore).toBe('herbivore');
  expect(russian.diet?.herbivore).toBe('растительноядный');
  expect(russian.stages?.Ypresian).toBe(english.stages?.Ypresian);
  expectPublic(russian);

  const metadata = await readMetadata(await api.request('/metadata'), 200);
  expect(metadata).toEqual({
    version: expect.any(String),
    schemaVersion: expect.any(String),
    source: {
      name: 'Open Paleo',
      url: 'https://github.com/open-paleo/data',
      attribution: 'Open Paleo contributors',
    },
    license: 'CC-BY-4.0',
    paleogeography: {
      model: expect.any(String),
      citation: expect.any(String),
      license: expect.any(String),
    },
    supportedLanguages: ['en', 'ru'],
    defaultLanguage: 'en',
  });
  expect(await readMetadata(await api.request('/metadata?lang=ru'), 200)).toEqual(metadata);
  expectPublic(metadata);
});

test('returns JSON for bad parameters and all unmatched Paleo paths', async () => {
  for (const path of [
    '/vocabulary?lang=xx',
    '/metadata?lang=xx',
    '/genera?lang=',
    '/genera?lang=en&lang=ru',
    '/genera?page=',
    '/genera?page=-1',
    '/genera?page=%2B1',
    '/genera?page=%201',
    '/genera?page=0',
    '/genera?pageSize=1&pageSize=2',
    '/%67enera/Aardonyx?lang=xx',
    '/clades/%FF',
    '/stratigraphy/Aguja?lang=en&lang=ru',
    '/genera?page=1.5',
    '/genera?page=1e2',
    '/genera?page=9007199254740992',
    '/genera?page=1&page=2',
    '/genera?pageSize=0',
    '/genera?pageSize=101',
    '/genera?q=aard&q=onyx',
    '/genera/Aardonyx?lang=ru&lang=en',
    '/genera/%E0%A4%A',
  ]) {
    expect(await json(await api.request(path), 400)).toEqual({
      error: { code: 'bad_request', message: expect.any(String) },
    });
  }
  for (const path of [
    '',
    '/missing/path',
    '/%2567enera/Aardonyx',
    '/%67enera/UnknownGenus',
    '/clades/Unknown',
    '/stratigraphy/Unknown',
    '/Clades/Abelisauridae',
    '/genera/UnknownGenus',
    '/genera/aardonyx',
    '/genera/__proto__',
    '/too/many/segments',
  ]) {
    expect(await json(await api.request(path), 404)).toEqual({
      error: { code: 'not_found', message: expect.any(String) },
    });
  }
});

test('returns a generic 500 response and logs the exception on the server', async () => {
  const log = spyOn(console, 'error').mockImplementation(() => {});
  try {
    expect(await json(await api.request('/genera/TestReadFailure'), 500)).toEqual({
      error: { code: 'internal_error', message: 'Internal server error' },
    });
    expect(log).toHaveBeenCalledWith('Open Paleo request failed', expect.any(Error));
  } finally {
    log.mockRestore();
  }
});

test('isolates an unreadable locale file and reports it as invalid-file in coverage', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dinowiki-paleo-test-'));
  try {
    await cp(new URL('../data/locales/ru/', import.meta.url), directory, {
      recursive: true,
    });
    await writeFile(join(directory, 'genera.json'), '{');
    await writeFile(
      join(directory, 'clades.json'),
      JSON.stringify({
        Sauropodiformes: {
          displayName: {
            text: 'Завроподиформы',
            sourceHash: sourceHash('Sauropodiformes'),
            status: 'reviewed',
          },
        },
      })
    );
    const paleo = await loadPaleo(pathToFileURL(directory + sep));
    expect(paleo.issues).toMatchObject([{ kind: 'invalid-file', path: ['genera'] }]);
    expect(
      paleo.coverage.genera.get(catalogKey(['genera', 'Aardonyx', 'description']))?.status
    ).toBe('invalid-file');
    const diet = paleo.coverage.vocabulary.get(catalogKey(['vocabulary', 'diet', 'herbivore']));
    expect(diet?.status === 'machine-translated' || diet?.status === 'reviewed').toBe(true);

    const server = await startServer(paleo);
    try {
      const english = await readDetail(await server.request('/genera/Aardonyx'), 200);
      const russian = await readDetail(await server.request('/genera/Aardonyx?lang=ru'), 200);
      expect(russian).toMatchObject({
        genus: english.genus,
        displayName: english.displayName,
        description: english.description,
        classification: {
          parent: { key: 'Sauropodiformes', displayName: 'Завроподиформы' },
        },
        species: [{ location: { locality: english.species[0]?.location?.locality } }],
      });
      expect(russian.classification.path.at(-1)).toEqual(russian.classification.parent);
      expect(russian.classification.parent.key).toBe(english.classification.parent.key);
      expect(await json(await server.request('/genera?lang=ru&q=Aardonyx'), 200)).toMatchObject({
        items: [
          {
            genus: english.genus,
            displayName: english.displayName,
            classification: { parent: russian.classification.parent },
          },
        ],
      });
      expect(await json(await server.request('/vocabulary?lang=ru'), 200)).toMatchObject({
        diet: { herbivore: 'растительноядный' },
      });
    } finally {
      await server.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('omits unavailable paleogeography from metadata', async () => {
  const paleo = await loadPaleo();
  const metadata = { ...paleo.metadata };
  delete metadata.paleogeography;
  const server = await startServer({ ...paleo, metadata });
  try {
    const response = await readMetadata(await server.request('/metadata'), 200);
    expect(response).not.toHaveProperty('paleogeography');
  } finally {
    await server.close();
  }
});

test('requires a valid dataset timestamp with an explicit zone', () => {
  expect(isDatasetDateTime('2026-12-19T10:27:50.631Z')).toBe(true);
  expect(isDatasetDateTime('2026-12-19T10:27:50+03:00')).toBe(true);
  expect(isDatasetDateTime('2026-12-19T10:27:50')).toBe(false);
  expect(isDatasetDateTime('2026-13-19T10:27:50Z')).toBe(false);
});

test('accepts only lowercase SHA-256 source hashes', () => {
  expect(isSourceHash('abc')).toBe(false);
  expect(isSourceHash('a'.repeat(64))).toBe(true);
  expect(isSourceHash('A'.repeat(64))).toBe(false);
  expect(isSourceHash('a'.repeat(63))).toBe(false);
});

test('keeps language and error sets closed and rejects extra error fields', () => {
  expect(paleoLanguages).toEqual(['en', 'ru']);
  expect(defaultPaleoLanguage).toBe('en');
  expect(paleoErrorCodes).toEqual(['bad_request', 'not_found', 'internal_error']);
  for (const error of [
    { code: 'unknown', message: 'invalid' },
    { code: 'not_found', message: 'invalid', stack: 'private' },
  ]) {
    expect(paleoErrorResponseSchema.safeParse({ error }).success).toBe(false);
  }
});

test('rejects unknown DTO fields and invalid counts without coercion', async () => {
  const page = await readList(await api.request('/genera?pageSize=1'), 200);
  for (const invalid of [
    {},
    { ...page, total: '1' },
    { ...page, page: 0 },
    { ...page, pageSize: 101 },
    { ...page, extra: true },
    { ...page, items: [{ ...page.items[0], translation: 'private' }] },
  ]) {
    expect(listGeneraResponseSchema.safeParse(invalid).success).toBe(false);
  }
});

test('preserves one-sided ages and zero and rejects invalid nested species fields', async () => {
  const detail = await readDetail(await api.request('/genera/Aardonyx'), 200);
  const [species] = detail.species;
  if (!species) throw new Error('Expected species');
  const period = { ...species.period, fromMa: null, toMa: 0 };
  const sample = { ...detail, species: [{ ...species, period }] } satisfies GenusDetail;
  expect(genusDetailSchema.parse(sample)).toEqual(sample);
  for (const invalid of [
    { ...period, toMa: '0' },
    { ...period, extra: true },
  ]) {
    expect(
      genusDetailSchema.safeParse({ ...detail, species: [{ ...species, period: invalid }] }).success
    ).toBe(false);
  }
});

test('distinguishes omitted paleogeography from explicit undefined or null', async () => {
  const metadata = await readMetadata(await api.request('/metadata'), 200);
  const { paleogeography, ...rest } = metadata;
  expect(paleogeography).toBeDefined();
  expect(paleoMetadataResponseSchema.parse(rest)).toEqual(rest);
  for (const invalid of [
    { ...rest, paleogeography: undefined },
    { ...rest, paleogeography: null },
    { ...rest, defaultLanguage: 'xx' },
    { ...rest, source: { ...rest.source, extra: true } },
  ]) {
    expect(paleoMetadataResponseSchema.safeParse(invalid).success).toBe(false);
  }
});

test('retains additional vocabulary groups and rejects malformed or lossy dictionaries', async () => {
  const groups = await readVocabulary(await api.request('/vocabulary'), 200);
  const extended = { ...groups, future: { label: 'Value' } } satisfies VocabularyResponse;
  const parsed: VocabularyResponse = vocabularyResponseSchema.parse(extended);
  expect(parsed).toEqual(extended);
  const { diet, ...missing } = groups;
  for (const invalid of [
    missing,
    { ...groups, diet: { ...diet, bad: false } },
    { ...groups, future: { label: 1 } },
    { ...groups, extra: 'invalid' },
    { ...groups, ['__proto__']: {} },
    { ...groups, future: { ['__proto__']: 'lost' } },
  ]) {
    expect(vocabularyResponseSchema.safeParse(invalid).success).toBe(false);
  }
});

test('reports only service health', async () => {
  const body = await json(await api.health(), 200);
  expect(body).toEqual({ status: 'ok' });
  expect(body).toEqual(healthResponseSchema.parse(body));
  for (const invalid of [{}, { status: 'unknown' }, { status: 'ok', version: 'private' }]) {
    expect(healthResponseSchema.safeParse(invalid).success).toBe(false);
  }
});

test('uses the public projection for decoded paths and preserves error precedence', async () => {
  for (const suffix of ['', '?lang=en', '?lang=ru']) {
    const genus = await readDetail(await api.request('/genera/Aardonyx' + suffix), 200);
    for (const path of ['/%67enera/%41ardonyx', '/Genera/Aardonyx']) {
      expect(await readDetail(await api.request(path + suffix), 200)).toEqual(genus);
    }
    for (const [path, encoded, schema] of [
      ['/clades/Abelisauridae', '/%63lades/%41belisauridae', cladeResponseSchema],
      ['/stratigraphy/Aguja', '/%73tratigraphy/%41guja', stratigraphyResponseSchema],
    ] as const) {
      const body = await json(await api.request(path + suffix), 200);
      expect(await json(await api.request(encoded + suffix), 200)).toEqual(body);
      expect(body).toEqual(schema.parse(body));
    }
  }
  for (const [invalid, first] of [
    ['/genera?lang=x&page=0&q=a&q=b', '/genera?lang=x'],
    ['/genera?page=0&q=a&q=b', '/genera?page=0'],
    ['/missing/path?lang=x', '/genera?lang=x'],
  ] as const) {
    expect(await json(await api.request(invalid), 400)).toEqual(
      await json(await api.request(first), 400)
    );
  }
});

test('selects section fields recursively and preserves partial translations', async () => {
  const paleo = await loadPaleo();
  const extra = { internal: 'private' };
  const ref = { id: 'r', year: 2020, also_cited_as: [{ title: 'Other' }] };
  const dispute = { summary: 'Uncertain' };
  const clade = {
    rank: 'family',
    taxonomy: ['Root'],
    description: 'Original',
    dispute,
    identifiers: [{ id: 'one' }],
    synonyms: [{ name: 'Alias', type: 'junior subjective' }],
    references: [ref],
  } as const;
  const unit = {
    description: 'Original',
    period: { to_ma: 0 },
    informal: false,
    dispute,
    references: [ref],
  };
  const privateRef = { ...ref, ...extra, also_cited_as: [{ title: 'Other', ...extra }] };
  const sourceClade = {
    ...clade,
    ...extra,
    dispute: { ...dispute, ...extra },
    identifiers: [{ id: 'one', ...extra }],
    synonyms: [{ ...clade.synonyms[0], ...extra }],
    references: [privateRef],
  };
  const sourceUnit = {
    ...unit,
    ...extra,
    period: { ...unit.period, ...extra },
    dispute: { ...dispute, ...extra },
    references: [privateRef],
  };
  const translations = {
    Example: {
      description: { text: 'Описание', sourceHash: sourceHash('Original'), status: 'reviewed' },
    },
  };
  const localization = createLocalization(
    {
      _metadata: paleo.metadata,
      tree: { Life: {} },
      genera: {},
      clades: { Example: sourceClade },
      stratigraphy: { Example: sourceUnit },
    },
    { clades: translations, stratigraphy: translations }
  );
  const server = await startServer({ ...paleo, ...localization, genusKeys: [] });
  try {
    for (const [suffix, description] of [
      ['', 'Original'],
      ['?lang=en', 'Original'],
      ['?lang=ru', 'Описание'],
    ] as const) {
      for (const [path, expected, schema] of [
        ['/clades/Example', clade, cladeResponseSchema],
        ['/stratigraphy/Example', unit, stratigraphyResponseSchema],
      ] as const) {
        const body = await json(await server.request(path + suffix), 200);
        expect(body).toEqual({ ...expected, description, displayName: 'Example' });
        expect(body).toEqual(schema.parse(body));
      }
    }
  } finally {
    await server.close();
  }
  for (const [expected, schema] of [
    [clade, cladeResponseSchema],
    [unit, stratigraphyResponseSchema],
  ] as const) {
    const good = { ...expected, displayName: 'Example' };
    for (const patch of [
      extra,
      { description: null },
      { displayName: 42 },
      { dispute: { ...dispute, ...extra } },
      { references: [{ ...ref, ...extra }] },
      { references: [{ ...ref, also_cited_as: [{ title: 'Other', ...extra }] }] },
      { references: [{ year: 2020 }] },
      { references: [{ id: 'r', year: '2020' }] },
    ]) {
      expect(schema.safeParse({ ...good, ...patch }).success).toBe(false);
    }
    expect(schema.safeParse(expected).success).toBe(false);
  }
  for (const patch of [
    { identifiers: sourceClade.identifiers },
    { synonyms: sourceClade.synonyms },
    { authors: undefined },
  ]) {
    expect(
      cladeResponseSchema.safeParse({ ...clade, displayName: 'Example', ...patch }).success
    ).toBe(false);
  }
  expect(
    stratigraphyResponseSchema.safeParse({
      ...unit,
      displayName: 'Example',
      period: sourceUnit.period,
    }).success
  ).toBe(false);
});

test('provides local stages and only direct children in both languages', async () => {
  for (const lang of paleoLanguages) {
    const context = genusContextSchema.parse(
      await (await api.request('/genera/Spinosaurus/context?lang=' + lang)).json()
    );
    expect(context.species.map((s) => [s.typeSpecies, s.described])).toEqual([
      [true, 1915],
      [false, 2026],
    ]);
    expect(
      context.stages.find((s) => s.key === 'Aptian')?.examples.some((e) => e.genus === 'Irritator')
    ).toBe(true);
    expect(context.branches.map((b) => b.total - b.items.length).sort()).toEqual([3, 5, 6]);
    for (const b of context.branches) {
      const full = branchSchema.parse(
        await (await api.request('/clades/' + b.root.key + '/children?lang=' + lang)).json()
      );
      expect(full.items.length).toBe(b.total);
      for (const node of b.items) expect(full.items).toContainEqual(node);
    }
  }
  expect((await api.request('/clades/Theropoda/children?offset=-1')).status).toBe(400);
  expect((await api.request('/genera/Unknown/context')).status).toBe(404);
});

test('localizes branch ranks and omits the unranked marker', async () => {
  for (const [key, ru, en] of [
    ['Massopoda', undefined, undefined],
    ['Allosauroidea', 'надсемейство', 'superfamily'],
    ['Spinosauridae', 'семейство', 'family'],
    ['Spinosaurinae', 'подсемейство', 'subfamily'],
    ['Aeolosaurini', 'триба', 'tribe'],
  ] as const) {
    for (const lang of ['ru', 'en'] as const) {
      const response = await api.request('/clades/' + key + '/children?lang=' + lang);
      const branch = branchSchema.parse(await response.json());
      expect(branch.root.rank).toBe(lang === 'ru' ? ru : en);
    }
  }
});

test('searches Dinosauria across ranks, preserving ancestry and locale', async () => {
  for (const key of [
    'Dinosauria',
    'Ornithischia',
    'Theropoda',
    'Spinosauridae',
    'Spinosaurinae',
    'Spinosaurus',
    'Tyrannosaurus',
  ]) {
    const result = taxaSchema.parse(
      await (await api.request('/taxa?lang=en&q=' + key.toLowerCase())).json()
    );
    const hit = result.items[0];
    expect(hit?.key).toBe(key);
    expect(hit?.path[0]).toBe('Dinosauria');
    expect(hit?.path.at(-1)).toBe(key);
    if (key === 'Spinosaurus') expect(hit?.path).toContain('Spinosauridae');
  }
  for (const q of ['', '?q=%20', '?q=x&q=y', '?q=x&lang=xx'])
    expect((await api.request('/taxa' + q)).status).toBe(400);
  const results = async (q: string) =>
    taxaSchema.parse(await (await api.request('/taxa?lang=ru&q=' + encodeURIComponent(q))).json())
      .items;
  expect((await results('птицетазовые'))[0]?.key).toBe('Ornithischia');
  expect(await results('saur')).toHaveLength(10);
  expect(await results('unknown123')).toEqual([]);
});

test('preserves explicit genus placement independently of disputes', async () => {
  for (const lang of paleoLanguages) {
    const children = async (key: string) =>
      branchSchema.parse(
        await (await api.request('/clades/' + key + '/children?lang=' + lang)).json()
      ).items;
    const root = await children('Dinosauria');
    expect(root.find((n) => n.key === 'Apatodon')?.placement).toBe('incertae sedis');
    const siblings = await children('Spinosaurinae');
    expect(siblings.find((n) => n.key === 'Oxalaia')).toEqual(
      expect.objectContaining({ kind: 'genus' })
    );
    expect(siblings.find((n) => n.key === 'Oxalaia')?.placement).toBeUndefined();
  }
});

test('periods preserve ages and count each species once across its explicit stages', async () => {
  const en = periodsSchema.parse(await json(await api.request('/periods'), 200));
  const ru = periodsSchema.parse(await json(await api.request('/periods?lang=ru'), 200));
  expect(ru.units.map((u) => [u.id, u.older, u.younger])).toEqual(
    en.units.map((u) => [u.id, u.older, u.younger])
  );
  expect(ru.units.filter((u) => u.kind === 'period').map((u) => u.name)).toEqual([
    'Триас',
    'Юра',
    'Мел',
  ]);
  expect(en.genera.find((g) => g.name === 'Aardonyx')?.records).toEqual({
    Jurassic: 1,
    'Early Jurassic': 1,
    Hettangian: 1,
    Sinemurian: 1,
  });
  expect(en.genera.find((g) => g.name === 'Anhuilong')?.records).toEqual({
    Jurassic: 1,
    'Middle Jurassic': 1,
  });
  expect((await api.request('/periods?lang=unknown')).status).toBe(400);
});
