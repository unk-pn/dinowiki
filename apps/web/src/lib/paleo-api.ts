import type {
  GenusDetail,
  ListGeneraQuery,
  ListGeneraResponse,
  PaleoErrorCode,
  PaleoErrorResponse,
  PaleoLanguage,
  PaleoMetadataResponse,
  VocabularyResponse,
} from '@dinowiki/contracts';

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
    const error = readPaleoError(body);
    super(error?.message ?? `Paleo API returned HTTP ${status}.`);
    this.name = 'PaleoHttpError';
    this.code = error?.code;
  }
}

function readPaleoError(
  value: unknown
): PaleoErrorResponse['error'] | undefined {
  if (!value || typeof value !== 'object' || !('error' in value)) return;
  const { error } = value;
  if (
    !error ||
    typeof error !== 'object' ||
    !('code' in error) ||
    !('message' in error) ||
    typeof error.message !== 'string'
  ) {
    return;
  }

  const { code, message } = error;
  if (
    code === 'bad_request' ||
    code === 'not_found' ||
    code === 'internal_error'
  ) {
    return { code, message };
  }
  return undefined;
}

async function getJson<T>(
  path: string,
  { lang, q, page, pageSize }: ListGeneraQuery & { lang: PaleoLanguage },
  signal?: AbortSignal
): Promise<T> {
  const origin = process.env.NEXT_PUBLIC_API_URL;
  if (!origin || !URL.canParse(origin)) throw new PaleoConfigurationError();
  const url = new URL(path, origin);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new PaleoConfigurationError();
  }

  url.searchParams.set('lang', lang);
  if (q !== undefined) url.searchParams.set('q', q);
  if (page !== undefined) url.searchParams.set('page', String(page));
  if (pageSize !== undefined)
    url.searchParams.set('pageSize', String(pageSize));

  const response = await fetch(url, {
    ...(signal !== undefined && { signal }),
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    // A proxy can return an HTTP error with a body outside the Paleo contract.
    const body: unknown = await response.json().catch(() => undefined);
    signal?.throwIfAborted();
    throw new PaleoHttpError(response.status, body);
  }

  return response.json();
}

export const paleoApi = {
  listGenera(
    query: ListGeneraQuery & { lang: PaleoLanguage },
    signal?: AbortSignal
  ) {
    return getJson<ListGeneraResponse>('/api/paleo/genera', query, signal);
  },
  getGenus(name: string, lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson<GenusDetail>(
      `/api/paleo/genera/${encodeURIComponent(name)}`,
      { lang },
      signal
    );
  },
  getMetadata(lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson<PaleoMetadataResponse>(
      '/api/paleo/metadata',
      { lang },
      signal
    );
  },
  getVocabulary(lang: PaleoLanguage, signal?: AbortSignal) {
    return getJson<VocabularyResponse>(
      '/api/paleo/vocabulary',
      { lang },
      signal
    );
  },
};
