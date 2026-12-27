import { expect, spyOn, test } from 'bun:test';

import type {
  GenusDetail,
  ListGeneraResponse,
  PaleoMetadataResponse,
  VocabularyResponse,
} from '@dinowiki/contracts';

import { PaleoHttpError } from './paleo-api';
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
        speciesCount: 0,
        species: [],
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

async function localApi(run: (requests: string[]) => Promise<void>) {
  const previous = process.env.NEXT_PUBLIC_API_URL;
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      requests.push(url.pathname + url.search);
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
      if (q === 'bad') await expect(result).rejects.toBeInstanceOf(SyntaxError);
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
test('cancels a pending body without caching or retrying', () =>
  localApi(async (requests) => {
    const client = getQueryClient();
    const options = paleoQueries.genera('en', { q: 'slow' });
    const started = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const transport = spyOn(globalThis, 'fetch');
    const body = spyOn(Response.prototype, 'json').mockImplementation(async () => {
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
      expect(transport.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
      expect(client.getQueryData(options.queryKey)).toBeUndefined();
      expect(requests).toHaveLength(1);
    } finally {
      finish.resolve();
      body.mockRestore();
      transport.mockRestore();
    }
  }));

test('preserves the HTTP status when the error code is unknown', () => {
  const error = new PaleoHttpError(404, { error: { code: 'future', message: 'unknown' } });
  expect(error.status).toBe(404);
  expect(error.code).toBeUndefined();
});
