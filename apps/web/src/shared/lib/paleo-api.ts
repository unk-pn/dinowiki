import type { z } from 'zod';

import {
  branchSchema,
  cladeResponseSchema,
  genusContextSchema,
  genusDetailSchema,
  type ListGeneraQuery,
  listGeneraResponseSchema,
  type PaleoErrorCode,
  paleoErrorResponseSchema,
  type PaleoLanguage,
  paleoMetadataResponseSchema,
  periodsSchema,
  type TaxaQuery,
  taxaSchema,
  type VocabularyResponse,
  vocabularyResponseSchema,
} from '@dinowiki/contracts';

export class PaleoContractError extends Error {
  constructor(readonly reason: 'json' | 'schema') {
    super('Invalid Paleo API response.');
    this.name = 'PaleoContractError';
  }
}

export class PaleoConfigurationError extends Error {
  constructor() {
    super('NEXT_PUBLIC_API_URL must be an HTTP(S) URL.');
    this.name = 'PaleoConfigurationError';
  }
}

export class PaleoHttpError extends Error {
  readonly code: PaleoErrorCode | undefined;

  constructor(
    readonly status: number,
    body: unknown
  ) {
    const error = paleoErrorResponseSchema.safeParse(body).data?.error;
    super(error?.message ?? `Paleo API returned HTTP ${status}.`);
    this.name = 'PaleoHttpError';
    this.code = error?.code;
  }
}

async function getJson<Output>(
  path: string,
  { lang, q, page, pageSize }: ListGeneraQuery & { lang: PaleoLanguage },
  schema: z.ZodType<Output>,
  signal?: AbortSignal
): Promise<z.infer<typeof schema>> {
  const origin = process.env.NEXT_PUBLIC_API_URL;
  if (!origin || !URL.canParse(origin)) throw new PaleoConfigurationError();
  const url = new URL(path, origin);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new PaleoConfigurationError();
  }

  url.searchParams.set('lang', lang);
  if (q !== undefined) url.searchParams.set('q', q);
  if (page !== undefined) url.searchParams.set('page', String(page));
  if (pageSize !== undefined) url.searchParams.set('pageSize', String(pageSize));

  const response = await fetch(url, {
    ...(signal !== undefined && { signal }),
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  signal?.throwIfAborted();
  let body: unknown;
  try {
    // Bun can decode an empty HTTP body as null. Keep it distinct from JSON null.
    const text = await response.text();
    signal?.throwIfAborted();
    body = JSON.parse(text);
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof Error && error.name === 'AbortError') throw error;
    if (!response.ok) throw new PaleoHttpError(response.status, undefined);
    if (error instanceof SyntaxError) throw new PaleoContractError('json');
    throw error;
  }
  if (!response.ok) throw new PaleoHttpError(response.status, body);
  const result = schema.safeParse(body);
  if (!result.success) throw new PaleoContractError('schema');
  return result.data;
}

export const paleoApi = {
  periods(lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson('/api/paleo/periods', { lang }, periodsSchema, signal);
  },
  taxa(params: TaxaQuery, signal?: AbortSignal) {
    return getJson('/api/paleo/taxa', params, taxaSchema, signal);
  },
  clade(key: string, lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson(
      '/api/paleo/clades/' + encodeURIComponent(key),
      { lang },
      cladeResponseSchema,
      signal
    );
  },
  context(name: string, lang: PaleoLanguage, stage: string, signal?: AbortSignal) {
    return getJson(
      '/api/paleo/genera/' +
        encodeURIComponent(name) +
        '/context' +
        (stage ? '?stage=' + encodeURIComponent(stage) : ''),
      { lang },
      genusContextSchema,
      signal
    );
  },
  children(key: string, lang: PaleoLanguage, offset: number, signal?: AbortSignal) {
    return getJson(
      '/api/paleo/clades/' + encodeURIComponent(key) + '/children?offset=' + offset,
      { lang },
      branchSchema,
      signal
    );
  },
  listGenera(query: ListGeneraQuery & { lang: PaleoLanguage }, signal?: AbortSignal) {
    return getJson('/api/paleo/genera', query, listGeneraResponseSchema, signal);
  },
  getGenus(name: string, lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson(
      `/api/paleo/genera/${encodeURIComponent(name)}`,
      { lang },
      genusDetailSchema,
      signal
    );
  },
  getMetadata(lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson('/api/paleo/metadata', { lang }, paleoMetadataResponseSchema, signal);
  },
  getVocabulary(lang: PaleoLanguage, signal?: AbortSignal): Promise<VocabularyResponse> {
    return getJson('/api/paleo/vocabulary', { lang }, vocabularyResponseSchema, signal);
  },
};
