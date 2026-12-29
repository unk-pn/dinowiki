import { expect, spyOn, test } from 'bun:test';

import { dehydrate, hydrate } from '@tanstack/react-query';

import type {
  GenusDetail,
  ListGeneraResponse,
  PaleoMetadataResponse,
  VocabularyResponse,
} from '@dinowiki/contracts';

import { paleoApi, PaleoContractError, PaleoHttpError } from './paleo-api';
import { paleoQueries } from './paleo-queries';
import { getQueryClient } from './query-client';

function payload(path: string) {
  switch (path) {
    case '/api/paleo/genera':
      return {
        items: [],
        total: 0,
        page: 2,
        pageSize: 24,
      } satisfies ListGeneraResponse;
    case '/api/paleo/metadata':
      return {
        version: '1',
        schemaVersion: '1',
        source: {
          name: 'Example',
          url: 'https://example.org',
          attribution: 'Example',
        },
        license: 'CC-BY-4.0',
        defaultLanguage: 'en',
        supportedLanguages: ['en', 'ru'],
      } satisfies PaleoMetadataResponse;
    case '/api/paleo/vocabulary':
      return {
        diet: {},
        locomotion: {},
        speciesStatus: {},
        epochs: {},
        stages: {},
        periodResolution: {},
        placement: {},
      } satisfies VocabularyResponse;
    case '/api/paleo/genera/A%2FB':
      return {
        genus: 'A/B',
        displayName: 'A/B',
        description: 'Fixture',
        etymology: null,
        locomotion: null,
        diet: null,
        speciesCount: 1,
        species: [
          {
            name: 'Fixture',
            status: 'valid',
            period: { epochKeys: [], stageKeys: [], fromMa: 0, toMa: null, resolution: null },
            lengthM: null,
            massKg: null,
            location: null,
          },
        ],
        references: [],
        classification: {
          parent: { key: 'Life', displayName: 'Life' },
          path: [],
          placement: null,
          disputeSummary: null,
        },
        period: {
          epochKeys: [],
          stageKeys: [],
          ageRangeMa: null,
          datedSpeciesCount: 0,
          resolutionKeys: [],
          speciesStatusKeys: [],
        },
      } satisfies GenusDetail;
    default:
      throw new Error('Unexpected ' + path);
  }
}

async function localApi(
  run: (requests: string[]) => Promise<void>,
  respond?: (path: string) => Response | Promise<Response>
) {
  const previous = process.env.NEXT_PUBLIC_API_URL;
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      requests.push(url.pathname + url.search);
      if (respond) return respond(url.pathname);
      switch (url.searchParams.get('q')) {
        case '404':
        case '503':
          return new Response('<html>', {
            status: Number(url.searchParams.get('q')),
          });
        case 'bad':
          return new Response('bad');
        case 'known':
          return Response.json(
            { error: { code: 'bad_request', message: 'invalid' } },
            { status: 400 }
          );

        default:
          return Response.json(payload(url.pathname));
      }
    },
  });
  try {
    process.env.NEXT_PUBLIC_API_URL = server.url.origin;
    await run(requests);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = previous;
    await server.stop(true);
  }
}
test('isolates server requests, languages, names and pages across the four endpoints', () =>
  localApi(async (requests) => {
    const client = getQueryClient();
    for (const lang of ['en', 'ru'] as const) {
      const queries = paleoQueries;
      await client.fetchQuery(queries.genera(lang, { q: 'a b', page: 2, pageSize: 24 }));
      await client.fetchQuery(queries.genus('A/B', lang));
      await client.fetchQuery(queries.metadata(lang));
      await client.fetchQuery(queries.vocabulary(lang));
    }
    expect(requests).toEqual(
      ['en', 'ru'].flatMap((lang) => [
        '/api/paleo/genera?lang=' + lang + '&q=a+b&page=2&pageSize=24',
        '/api/paleo/genera/A%2FB?lang=' + lang,
        '/api/paleo/metadata?lang=' + lang,
        '/api/paleo/vocabulary?lang=' + lang,
      ])
    );
    const key = paleoQueries.genera('en', {
      q: 'a b',
      page: 2,
      pageSize: 24,
    }).queryKey;
    expect(client.getQueryData(key)).toBeDefined();
    expect(getQueryClient().getQueryData(key)).toBeUndefined();
    for (const params of [
      { q: 'a b', page: 1 },
      { q: 'b', page: 2 },
    ]) {
      expect(
        client.getQueryData(paleoQueries.genera('en', { ...params, pageSize: 24 }).queryKey)
      ).toBeUndefined();
    }
    expect(client.getQueryData(paleoQueries.genus('Other', 'en').queryKey)).toBeUndefined();
  }));
test('preserves status and rejects invalid JSON without a server retry', () =>
  localApi(async (requests) => {
    const client = getQueryClient();
    for (const q of ['404', '503', 'bad', 'known']) {
      const options = paleoQueries.genera('ru', { q });
      const result = client.fetchQuery(options);
      if (q === 'bad')
        await expect(result).rejects.toMatchObject({ name: 'PaleoContractError', reason: 'json' });
      else {
        await expect(result).rejects.toBeInstanceOf(PaleoHttpError);
        await expect(result).rejects.toMatchObject(
          q === 'known' ? { status: 400, code: 'bad_request' } : { status: Number(q) }
        );
      }
      expect(client.getQueryData(options.queryKey)).toBeUndefined();
    }
    expect(requests).toHaveLength(4);
  }));
for (const status of [200, 500])
  test('cancels a pending body without caching or retrying ' + status, () =>
    localApi(
      async (requests) => {
        const client = getQueryClient();
        const options = paleoQueries.genera('en', { q: 'slow' });
        const started = Promise.withResolvers<void>();
        const finish = Promise.withResolvers<void>();
        const transport = spyOn(globalThis, 'fetch');
        const body = spyOn(Response.prototype, 'text').mockImplementation(async () => {
          started.resolve();
          await finish.promise;
          throw new SyntaxError('cancelled');
        });
        try {
          const result = client.fetchQuery(options);
          const rejected = result.catch((error: unknown) => error);
          await started.promise;
          await client.cancelQueries({ queryKey: options.queryKey });
          expect(await rejected).toBeInstanceOf(Error);
          expect(client.getQueryState(options.queryKey)).toMatchObject({
            fetchStatus: 'idle',
            error: null,
          });
          expect(transport.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
          expect(client.getQueryData(options.queryKey)).toBeUndefined();
          expect(requests).toHaveLength(1);
        } finally {
          finish.resolve();
          body.mockRestore();
          transport.mockRestore();
        }
      },
      () => new Response('late', { status })
    )
  );

test('preserves the HTTP status when the error code is unknown', () => {
  const error = new PaleoHttpError(404, { error: { code: 'future', message: 'unknown' } });
  expect(error.status).toBe(404);
  expect(error.code).toBeUndefined();
});

for (const endpoint of [
  {
    path: '/api/paleo/genera',
    field: 'total',
    query: (client: ReturnType<typeof getQueryClient>) =>
      client.fetchQuery(paleoQueries.genera('en')),
  },
  {
    path: '/api/paleo/genera/A%2FB',
    field: 'species',
    query: (client: ReturnType<typeof getQueryClient>) =>
      client.fetchQuery(paleoQueries.genus('A/B', 'en')),
  },
  {
    path: '/api/paleo/metadata',
    field: 'source',
    query: (client: ReturnType<typeof getQueryClient>) =>
      client.fetchQuery(paleoQueries.metadata('en')),
  },
  {
    path: '/api/paleo/vocabulary',
    field: 'diet',
    query: (client: ReturnType<typeof getQueryClient>) =>
      client.fetchQuery(paleoQueries.vocabulary('en')),
  },
]) {
  test('validates before caching and hydrating ' + endpoint.path, async () => {
    const valid = payload(endpoint.path);
    const missing = Object.fromEntries(
      Object.entries(valid).filter(([key]) => key !== endpoint.field)
    );
    const extra = { ...valid, internal: 'private' };
    const invalid = [{}, missing, { ...valid, [endpoint.field]: false }, extra];
    let body: unknown = valid;
    await localApi(
      async (requests) => {
        for (const value of invalid) {
          body = value;
          const client = getQueryClient();
          const result = endpoint.query(client);
          await expect(result).rejects.toBeInstanceOf(PaleoContractError);
          await expect(result).rejects.toMatchObject({ reason: 'schema' });
          expect(
            client
              .getQueryCache()
              .getAll()
              .map((q) => q.state.data)
          ).toEqual([undefined]);
          expect(dehydrate(client).queries).toHaveLength(0);
        }
        body = valid;
        const server = getQueryClient();
        expect(await endpoint.query(server)).toEqual(valid);
        const client = getQueryClient();
        hydrate(client, dehydrate(server));
        expect(await endpoint.query(client)).toEqual(valid);
        expect(requests).toHaveLength(invalid.length + 1);
        const query = client.getQueryCache().getAll()[0];
        const updated = query?.state.dataUpdatedAt;
        body = extra;
        await client.invalidateQueries();
        await expect(endpoint.query(client)).rejects.toBeInstanceOf(PaleoContractError);
        expect(query?.state.data).toEqual(valid);
        expect(query?.state.dataUpdatedAt).toBe(updated);
      },
      () => Response.json(body)
    );
  });
}

test('distinguishes malformed JSON, closed nested objects and open dictionaries', async () => {
  let body = '';
  await localApi(
    async () => {
      for (body of ['', '{', '<html>']) {
        await expect(paleoApi.getMetadata('ru')).rejects.toMatchObject({ reason: 'json' });
      }
      body = 'null';
      await expect(paleoApi.getMetadata('ru')).rejects.toMatchObject({ reason: 'schema' });
      const metadata = payload('/api/paleo/metadata');
      body = JSON.stringify({ ...metadata, source: { ...metadata.source, internal: 'private' } });
      await expect(paleoApi.getMetadata('ru')).rejects.toMatchObject({ reason: 'schema' });
      const vocabulary = { ...payload('/api/paleo/vocabulary'), other: { key: 'label' } };
      body = JSON.stringify(vocabulary);
      expect(await paleoApi.getVocabulary('en')).toMatchObject({ other: { key: 'label' } });
      body = body.replace('"other"', '"__proto__"');
      await expect(paleoApi.getVocabulary('ru')).rejects.toMatchObject({ reason: 'schema' });
      body = JSON.stringify({ ...vocabulary, other: { key: 42 } });
      await expect(paleoApi.getVocabulary('ru')).rejects.toMatchObject({ reason: 'schema' });
    },
    () => new Response(body)
  );
});

test('keeps transport failures and direct cancellation distinct from invalid responses', async () => {
  await localApi(async () => {
    const controller = new AbortController();
    const reason = new DOMException('Stopped', 'AbortError');
    controller.abort(reason);
    await expect(paleoApi.getGenus('A/B', 'en', controller.signal)).rejects.toBe(reason);
    const failure = new TypeError('broken stream');
    const read = spyOn(Response.prototype, 'text').mockRejectedValue(failure);
    try {
      await expect(paleoApi.getMetadata('en')).rejects.toBe(failure);
    } finally {
      read.mockRestore();
    }
  });
});

for (const [status, code] of [
  [400, 'bad_request'],
  [404, 'not_found'],
  [500, 'internal_error'],
] as const) {
  test('preserves HTTP ' + status + ' and recognizes only strict Paleo errors', async () => {
    const error = { code, message: 'private' };
    let body = JSON.stringify({ error });
    await localApi(
      async (requests) => {
        const load = () => getQueryClient().fetchQuery(paleoQueries.metadata('ru'));
        await expect(load()).rejects.toMatchObject({ status, code });
        for (body of [
          '',
          '<html>',
          '{}',
          JSON.stringify({ error, internal: true }),
          JSON.stringify({ error: { ...error, internal: true } }),
        ]) {
          await expect(load()).rejects.toMatchObject({ status, code: undefined });
        }
        expect(requests).toHaveLength(6);
      },
      () => new Response(body, { status })
    );
  });
}

test('cancelling before headers restores the previous successful query', async () => {
  const started = Promise.withResolvers<void>();
  const late = Promise.withResolvers<Response>();
  let initial = true;
  await localApi(
    async (requests) => {
      const client = getQueryClient();
      const options = paleoQueries.genera('en');
      const valid = await client.fetchQuery(options);
      initial = false;
      await client.invalidateQueries();
      const result = client.fetchQuery(options);
      try {
        await started.promise;
        await client.cancelQueries({ queryKey: options.queryKey });
        expect(await result).toEqual(valid);
      } finally {
        late.resolve(Response.json({}));
      }
      expect(client.getQueryState(options.queryKey)).toMatchObject({
        data: valid,
        status: 'success',
        fetchStatus: 'idle',
        error: null,
      });
      expect(requests).toHaveLength(2);
    },
    (path) => {
      if (initial) return Response.json(payload(path));
      started.resolve();
      return late.promise;
    }
  );
});

test('keeps locale, genus, stages and branch offsets distinct', () => {
  const keys = [
    paleoQueries.context('Spinosaurus', 'en'),
    paleoQueries.context('Spinosaurus', 'ru'),
    paleoQueries.context('Spinosaurus', 'ru', 'Aptian'),
    paleoQueries.context('Irritator', 'ru'),
    paleoQueries.children('Theropoda', 'ru', 0),
    paleoQueries.children('Theropoda', 'ru', 8),
    paleoQueries.children('Theropoda', 'en', 8),
  ].map((query) => JSON.stringify(query.queryKey));
  expect(new Set(keys).size).toBe(keys.length);
});
