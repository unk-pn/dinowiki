import type { Genus } from '@open-paleo/types';
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { once } from 'node:events';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { catalogKey } from './catalog';
import { loadPaleo } from './load';
import { createPaleoRouter } from './routes';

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

type GenusResponse = Genus & { displayName: string };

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

test('serves default English and Russian at the genus and species levels', async () => {
  const english = await json<GenusResponse>(
    await api.request('/genera/Aardonyx'),
    200
  );
  const russian = await json<GenusResponse>(
    await api.request('/genera/Aardonyx?lang=ru'),
    200
  );
  expect(english).toEqual(
    await json(await api.request('/genera/Aardonyx?lang=en'), 200)
  );
  expect(english.displayName).toBe('Aardonyx');
  expect(russian.displayName).toBe('Аардоникс');
  expect(russian.description).not.toBe(english.description);
  expect(russian.genus).toBe('Aardonyx');
  const original = english.species.find(
    (species) => species.name === 'Aardonyx celestae'
  );
  const localized = russian.species.find(
    (species) => species.name === 'Aardonyx celestae'
  );
  expect(original?.etymology).not.toBe(localized?.etymology);
  expect(original?.type_specimen?.material).not.toBe(
    localized?.type_specimen?.material
  );
  expect(original?.type_specimen?.specimen_id).toEqual(
    localized?.type_specimen?.specimen_id
  );
  expect(russian.references).toEqual(english.references);
  expectPublic(english);
  expectPublic(russian);
});

test('falls back to English both within a translated record and for untranslated entities', async () => {
  const path = '/genera/Abydosaurus';
  const original = await json<GenusResponse>(await api.request(path), 200);
  const localized = await json<GenusResponse>(
    await api.request(`${path}?lang=ru`),
    200
  );
  expect(localized.displayName).toBe('Абидозавр');
  expect(localized.species[0].location?.locality).toBe('DNM 16');
  expect(localized.species[0].location?.notes).not.toBe(
    original.species[0].location?.notes
  );
  for (const entityPath of [
    '/genera/Achillesaurus',
    '/clades/Abelisauridae',
    '/stratigraphy/Aguja',
  ]) {
    expect(await json(await api.request(`${entityPath}?lang=ru`), 200)).toEqual(
      await json(await api.request(entityPath), 200)
    );
  }
});

test('serves vocabulary labels with fallback and public source metadata', async () => {
  const english = await json<Record<string, Record<string, string>>>(
    await api.request('/vocabulary?lang=en'),
    200
  );
  const russian = await json<Record<string, Record<string, string>>>(
    await api.request('/vocabulary?lang=ru'),
    200
  );
  expect(english.diet?.herbivore).toBe('herbivore');
  expect(russian.diet?.herbivore).toBe('растительноядный');
  expect(russian.stages?.Ypresian).toBe(english.stages?.Ypresian);
  expectPublic(russian);

  const metadata = await json(await api.request('/metadata'), 200);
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
  });
  expectPublic(metadata);
});

test('returns JSON for bad parameters and all unmatched Paleo paths', async () => {
  for (const path of [
    '/vocabulary?lang=xx',
    '/genera/Aardonyx?lang=ru&lang=en',
    '/genera/%E0%A4%A',
  ]) {
    expect(await json(await api.request(path), 400)).toEqual({
      error: { code: 'bad_request', message: expect.any(String) },
    });
  }
  for (const path of [
    '',
    '/genera',
    '/missing/path',
    '/genera/UnknownGenus',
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
      expect(
        await json(await server.request('/genera/Aardonyx?lang=ru'), 200)
      ).toEqual(await json(await server.request('/genera/Aardonyx'), 200));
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
