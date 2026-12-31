import { type QueryClient, queryOptions } from '@tanstack/react-query';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { paleoQueries } from '@/shared/lib/paleo-queries';

export const root = 'Dinosauria';
export const overview = [root, 'Ornithischia', 'Saurischia'];

export function allChildren(key: string, locale: PaleoLanguage) {
  return queryOptions({
    queryKey: ['paleo', 'branch', key, locale],
    queryFn: async ({ client, signal }) => {
      const page = (offset: number) =>
        client.fetchQuery(paleoQueries.children(key, locale, offset));
      const first = await page(0);
      const items = [...first.items];
      if (first.next) {
        const size = first.next;
        for (let offset = size; offset < first.total; offset += size * 4) {
          signal.throwIfAborted();
          const batch = Array.from(
            { length: Math.min(4, Math.ceil((first.total - offset) / size)) },
            (_, i) => page(offset + i * size)
          );
          for (const part of await Promise.all(batch)) items.push(...part.items);
        }
      }
      return { ...first, items, next: null };
    },
  });
}

export function focusedPath(path: string[], kind: 'genus' | 'clade') {
  const opened = path.slice(0, -1);
  const target = path.at(-1);
  const genusFocus = kind === 'genus' ? (target ?? null) : null;
  return {
    opened,
    route: path,
    selected: path,
    genusFocus,
    full: genusFocus ? [] : opened,
    revealed: [],
  };
}

export async function prefetchTree(client: QueryClient, locale: PaleoLanguage, genus: string) {
  const query = paleoQueries.taxa(genus || root, locale);
  await client.prefetchQuery(query);
  const hit = client
    .getQueryData(query.queryKey)
    ?.items.find((n) => n.kind === 'genus' && n.key === genus);
  const selection = hit
    ? focusedPath(hit.path, hit.kind)
    : { opened: overview, genusFocus: null, route: [], selected: [], full: [], revealed: [] };
  await Promise.all([
    ...selection.opened.map((key) => client.prefetchQuery(allChildren(key, locale))),
    ...(hit ? [client.prefetchQuery(paleoQueries.genus(genus, locale))] : []),
  ]);
  return selection;
}
