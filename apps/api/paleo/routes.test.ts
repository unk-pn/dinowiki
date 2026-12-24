import type {
  GenusDetail,
  ListGeneraResponse,
  PaleoMetadataResponse,
  VocabularyResponse,
} from '@dinowiki/contracts';
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { catalogKey } from './catalog';
import { loadPaleo } from './load';
import { toGenusSummary } from './public';
import { createPaleoRouter } from './routes';
import { sourceHash } from './source-hash';

async function startServer(paleo: Awaited<ReturnType<typeof loadPaleo>>) {
  const app = express();
  app.use('/api/paleo', createPaleoRouter(paleo));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    server.close();
    throw new Error('Expected an HTTP address');
  }
  return {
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

async function json<T = unknown>(
  response: Response,
  status: number
): Promise<T> {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toStartWith('application/json');
  return (await response.json()) as T;
}

const privateKeys = [
  'sourceHash',
  'translation',
  'coverage',
  'issues',
  'warnings',
  'glossary',
];
function expectPublic(value: unknown) {
  if (value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (privateKeys.includes(key))
      throw new Error(`Exposed editorial key: ${key}`);
    expectPublic(child);
  }
}

test('serves genus detail in both languages with stable classification and species keys', async () => {
  const english = await json<GenusDetail>(
    await api.request('/genera/Aardonyx'),
    200
  );
  const russian = await json<GenusDetail>(
    await api.request('/genera/Aardonyx?lang=ru'),
    200
  );
  expect(english).toEqual(
    await json(await api.request('/genera/Aardonyx?lang=en'), 200)
  );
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
  const list = (query: string) =>
    api
      .request(`/genera?${query}`)
      .then((res) => json<ListGeneraResponse>(res, 200));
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
    items: [{ genus: 'Achillesaurus', displayName: 'Ахиллезавр' }],
    total: 1,
  });
  expect(await list('lang=ru&q=willinakaqe')).toMatchObject({
    items: [{ genus: 'Willinakaqe', displayName: 'Willinakaqe' }],
    total: 1,
  });
});

test('paginates in canonical order across languages', async () => {
  const list = (query: string) =>
    api
      .request(`/genera?${query}`)
      .then((res) => json<ListGeneraResponse>(res, 200));
  const defaults = await list('');
  expect(defaults).toMatchObject({ page: 1, pageSize: 24 });
  expect(defaults.items).toHaveLength(24);
  expect(await list('q=%20%20')).toEqual(defaults);
  const pageOne = await list('pageSize=2');
  const pageTwo = await list('lang=ru&page=2&pageSize=2');
  expect(pageTwo.total).toBe(pageOne.total);
  expect(pageOne.total).toBe(defaults.total);
  const keys = [...pageOne.items, ...pageTwo.items].map(({ genus }) => genus);
  expect(keys).toEqual(defaults.items.slice(0, 4).map(({ genus }) => genus));
  expect(keys).toEqual([
    'Aardonyx',
    'Abdarainurus',
    'Abditosaurus',
    'Abelisaurus',
  ]);
  const last = await list(`page=${defaults.total}&pageSize=1`);
  expect(last.items).toHaveLength(1);
  expect(await list('page=9007199254740991&pageSize=100')).toMatchObject({
    items: [],
    total: defaults.total,
  });
});

test('aggregates recorded periods while preserving caveats and missing values', async () => {
  const multi = await json<GenusDetail>(
    await api.request('/genera/Dicraeosaurus'),
    200
  );
  expect(multi.speciesCount).toBe(2);
  expect(multi.period).toEqual({
    epochKeys: ['Late Jurassic', 'Early Cretaceous'],
    stageKeys: ['Kimmeridgian', 'Tithonian', 'Berriasian'],
    ageRangeMa: { fromMa: 154.8, toMa: 137.05 },
    datedSpeciesCount: 2,
    resolutionKeys: ['unit'],
    speciesStatusKeys: ['valid'],
  });
  expect(multi.species.map(({ period }) => period.resolution)).toEqual([
    null,
    'unit',
  ]);

  const undated = await json<GenusDetail>(
    await api.request('/genera/Apatodon'),
    200
  );
  expect(undated).toMatchObject({
    speciesCount: 1,
    diet: null,
    locomotion: null,
    period: {
      epochKeys: [
        'Early Jurassic',
        'Middle Jurassic',
        'Late Jurassic',
        'Early Cretaceous',
      ],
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

test('uses complete intervals when a genus contains a one-sided or undated record', async () => {
  const paleo = await loadPaleo();
  const genus = paleo.getEntity('genera', 'Aardonyx', 'en')!;
  const species = genus.species[0];
  const summary = toGenusSummary(
    'Aardonyx',
    {
      ...genus,
      species: [
        species,
        {
          ...species,
          status: 'disputed',
          period: {
            from_ma: 250,
            stage: ['Hettangian'],
            resolution: 'horizon',
          },
        },
        { ...species, period: {} },
      ],
    },
    (key) => ({ key, displayName: key })
  );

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
  const original = await json<GenusDetail>(await api.request(path), 200);
  const localized = await json<GenusDetail>(
    await api.request(`${path}?lang=ru`),
    200
  );
  expect(localized.displayName).toBe('Абидозавр');
  expect(localized.species[0]?.location?.locality).toBe('DNM 16');
  expect(localized.species[0]?.location?.notes).not.toBe(
    original.species[0]?.location?.notes
  );

  const untranslated = await json<GenusDetail>(
    await api.request('/genera/Willinakaqe'),
    200
  );
  expect(
    await json(await api.request('/genera/Willinakaqe?lang=ru'), 200)
  ).toMatchObject({
    displayName: 'Willinakaqe',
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
  const english = await json<VocabularyResponse>(
    await api.request('/vocabulary?lang=en'),
    200
  );
  const russian = await json<VocabularyResponse>(
    await api.request('/vocabulary?lang=ru'),
    200
  );
  expect(english.diet?.herbivore).toBe('herbivore');
  expect(russian.diet?.herbivore).toBe('растительноядный');
  expect(russian.stages?.Ypresian).toBe(english.stages?.Ypresian);
  expectPublic(russian);

  const metadata = await json<PaleoMetadataResponse>(
    await api.request('/metadata'),
    200
  );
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
  expect(await json(await api.request('/metadata?lang=ru'), 200)).toEqual(
    metadata
  );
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
    expect(
      await json(await api.request('/genera/TestReadFailure'), 500)
    ).toEqual({
      error: { code: 'internal_error', message: 'Internal server error' },
    });
    expect(log).toHaveBeenCalledWith(
      'Open Paleo request failed',
      expect.any(Error)
    );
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
    expect(paleo.issues).toMatchObject([
      { kind: 'invalid-file', path: ['genera'] },
    ]);
    expect(
      paleo.coverage.genera.get(
        catalogKey(['genera', 'Aardonyx', 'description'])
      )?.status
    ).toBe('invalid-file');
    const diet = paleo.coverage.vocabulary.get(
      catalogKey(['vocabulary', 'diet', 'herbivore'])
    );
    expect(
      diet?.status === 'machine-translated' || diet?.status === 'reviewed'
    ).toBe(true);

    const server = await startServer(paleo);
    try {
      const english = await json<GenusDetail>(
        await server.request('/genera/Aardonyx'),
        200
      );
      const russian = await json<GenusDetail>(
        await server.request('/genera/Aardonyx?lang=ru'),
        200
      );
      expect(russian).toMatchObject({
        genus: english.genus,
        displayName: english.displayName,
        description: english.description,
        classification: {
          parent: { key: 'Sauropodiformes', displayName: 'Завроподиформы' },
        },
        species: [
          { location: { locality: english.species[0]?.location?.locality } },
        ],
      });
      expect(russian.classification.path.at(-1)).toEqual(
        russian.classification.parent
      );
      expect(russian.classification.parent.key).toBe(
        english.classification.parent.key
      );
      expect(
        await json(await server.request('/genera?lang=ru&q=Aardonyx'), 200)
      ).toMatchObject({
        items: [
          {
            genus: english.genus,
            displayName: english.displayName,
            classification: { parent: russian.classification.parent },
          },
        ],
      });
      expect(
        await json(await server.request('/vocabulary?lang=ru'), 200)
      ).toMatchObject({
        diet: { herbivore: 'растительноядный' },
      });
    } finally {
      await server.close();
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
