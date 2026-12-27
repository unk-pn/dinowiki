const decimalDigits = /^\d+$/;

export const pageSize = 24;
export interface CatalogParams {
  q: string;
  page: number;
}

export function parseCatalogParams(q: string[], page: string[]): CatalogParams {
  const query = q.length === 1 ? q[0] : undefined;
  const value = page.length === 1 ? page[0] : undefined;
  const number =
    value !== undefined && decimalDigits.test(value) ? Number(value) : 1;
  return {
    q: query?.trim().normalize('NFC') ?? '',
    page: Number.isSafeInteger(number) && number > 0 ? number : 1,
  };
}

export function catalogHref(path: string, { q, page }: CatalogParams) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (page !== 1) params.set('page', String(page));
  return params.size ? path + '?' + params : path;
}
