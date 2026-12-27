import { afterEach, expect, spyOn, test } from 'bun:test';

import type { GenusDetail, GenusReference, PaleoLanguage } from '@dinowiki/contracts';

import en from '@/i18n/messages/en.json';
import ru from '@/i18n/messages/ru.json';
import { cleanupDom, disposers, setupDom } from '@/shared/testing/test-utils';

afterEach(cleanupDom);

const empty = {
  id: 'empty',
  title: '',
  authors: null,
  year: null,
  journal: null,
  book: null,
  volume: null,
  issue: null,
  pages: null,
  doi: null,
  isbn: null,
  url: null,
} satisfies GenusReference;

async function renderRecord(locale: PaleoLanguage, references: GenusReference[]) {
  setupDom('http://localhost/' + locale + '/catalog/Example');
  const { render, cleanup, act } = await import('@testing-library/react/pure');
  const { notifyManager, QueryClient, QueryClientProvider } = await import('@tanstack/react-query');
  const { NextIntlClientProvider } = await import('next-intl');
  const { paleoQueries } = await import('@/shared/lib/paleo-queries');
  const { GenusRecord } = await import('./record');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const data = {
    genus: 'Example',
    displayName: 'Example',
    description: 'Original text',
    diet: null,
    speciesCount: 0,
    etymology: null,
    locomotion: null,
    species: [],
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
    references,
  } satisfies GenusDetail;
  const { queryKey } = paleoQueries.genus(data.genus, locale);
  client.setQueryData(queryKey, data);
  disposers.push(() => client.clear(), cleanup);
  const view = render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : ru} timeZone="UTC">
      <QueryClientProvider client={client}>
        <GenusRecord locale={locale} genus={data.genus} />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  return {
    view,
    async failRefresh() {
      const request = spyOn(globalThis, 'fetch').mockImplementation(
        Object.assign(async () => new Response('bad', { status: 500 }), {
          preconnect: fetch.preconnect,
        })
      );
      disposers.push(() => {
        request.mockRestore();
      });
      await act(async () => {
        await client.invalidateQueries({ queryKey });
        await new Promise<void>((resolve) => notifyManager.schedule(resolve));
      });
      expect(client.getQueryState(queryKey)?.status).toBe('error');
    },
  };
}

for (const locale of ['en', 'ru'] as const) {
  test('preserves numeric zero and source order in ' + locale, async () => {
    const { view } = await renderRecord(locale, [
      empty,
      { ...empty, id: 'year', year: 0 },
      { ...empty, id: 'title', year: 0, title: 'Paper' },
      { ...empty, id: 'text', authors: 'Author', year: 2020 },
    ]);
    expect(view.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '0',
      '0 · Paper',
      'Author · 2020',
    ]);
  });
}
test('uses safe links and falls back to DOI or URL for missing citations', async () => {
  const { view } = await renderRecord('en', [
    { ...empty, id: 'doi', url: 'javascript:bad', doi: '10/example' },
    { ...empty, id: 'both', url: 'https://example.org/', doi: '10/other' },
    { ...empty, id: 'url', url: 'http://example.org/' },
    { ...empty, id: 'label', title: 'Title', doi: '10/title' },
  ]);
  expect(
    view.getAllByRole('listitem').map((item) => {
      const a = item.querySelector('a');
      return [a?.textContent, a?.href];
    })
  ).toEqual([
    ['10/example', 'https://doi.org/10/example'],
    ['10/other', 'https://example.org/'],
    ['http://example.org/', 'http://example.org/'],
    ['Title', 'https://doi.org/10/title'],
  ]);
});
test('omits empty sources and retains the description after failed refresh', async () => {
  const { view, failRefresh } = await renderRecord('ru', [
    empty,
    { ...empty, id: 'bad', url: 'file:///bad' },
  ]);
  expect(view.queryByRole('list')).toBeNull();
  expect(view.queryByText(ru.Catalog.sources)).toBeNull();
  await failRefresh();
  expect(view.getByText('Original text')).toBeDefined();
});
