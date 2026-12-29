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
  client.setQueryData(paleoQueries.context(data.genus, locale).queryKey, {
    species: [],
    introduction: data.description,
    chart: null,
    branches: [],
    stages: [],
  });
  client.setQueryData(paleoQueries.vocabulary(locale).queryKey, {
    diet: {},
    locomotion: {},
    speciesStatus: {},
    epochs: {},
    stages: {},
    periodResolution: {},
    placement: {},
  });
  client.setQueryData(paleoQueries.metadata(locale).queryKey, {
    version: '1',
    schemaVersion: '1',
    source: { name: 'Open Paleo', url: 'https://example.org/', attribution: 'Contributors' },
    license: 'CC-BY-4.0',
    supportedLanguages: ['en', 'ru'],
    defaultLanguage: 'en',
  });
  disposers.push(() => client.clear(), cleanup);
  const view = render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : ru} timeZone="UTC">
      <QueryClientProvider client={client}>
        <GenusRecord locale={locale} genus={data.genus} />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  await act(async () =>
    view.getByRole('tab', { name: locale === 'ru' ? ru.Genus.sources : en.Genus.sources }).click()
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
  expect(view.queryByRole('heading', { name: ru.Genus.papers })).toBeNull();
  const { act } = await import('@testing-library/react/pure');
  await act(async () => view.getByRole('tab', { name: ru.Genus.overview }).click());
  await failRefresh();
  expect(view.getByText('Original text')).toBeDefined();
});

test('keeps only the first three of four citations interactive until expanded', async () => {
  const { view } = await renderRecord(
    'en',
    Array.from({ length: 4 }, (_, i) => ({
      ...empty,
      id: String(i),
      title: 'Title ' + i,
      url: 'https://example.org/' + i,
    }))
  );
  const fourth = view.getByText('Title 3');
  expect(fourth.closest('li')?.hasAttribute('inert')).toBe(true);
  const { act } = await import('@testing-library/react/pure');
  await act(async () => view.getByRole('button', { name: 'Show 1 more publication' }).click());
  expect(fourth.closest('li')?.hasAttribute('inert')).toBe(false);
});
