export const pageSize = 24;
export type CatalogParams = { q: string; page: number };

export function parseCatalogParams(q: string[], page: string[]): CatalogParams {
  const number =
    page.length === 1 && /^\d+$/.test(page[0]) ? Number(page[0]) : 1;
  return {
    q: q.length === 1 ? q[0].trim().normalize('NFC') : '',
    page: Number.isSafeInteger(number) && number > 0 ? number : 1,
  };
}

export function catalogHref(path: string, { q, page }: CatalogParams) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (page !== 1) params.set('page', String(page));
  return params.size ? path + '?' + params : path;
}
