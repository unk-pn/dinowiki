import { spyOn } from 'bun:test';

import { install } from '@sinonjs/fake-timers';

import type { ListGeneraResponse } from '@dinowiki/contracts';

import messages from '@/i18n/messages/en.json';
import { disposers, setupDom } from '@/shared/testing/test-utils';

function list(genus: string, total = 1) {
  return {
    items: genus
      ? [
          {
            genus,
            displayName: genus,
            diet: null,
            speciesCount: 1,
            classification: { parent: { key: 'Life', displayName: 'Life' } },
            period: {
              epochKeys: [],
              stageKeys: [],
              ageRangeMa: null,
              datedSpeciesCount: 0,
              resolutionKeys: [],
              speciesStatusKeys: [],
            },
          },
        ]
      : [],
    page: 1,
    pageSize: 24,
    total: genus ? total : 0,
  } satisfies ListGeneraResponse;
}

interface CatalogOptions {
  earlyInput?: string;
  total?: number;
  gcTime?: number;
  historyState?: unknown;
  initialQuery?: string;
  delayedQuery?: string;
  failOnce?: string;
}

export async function renderCatalog({
  earlyInput,
  total = 1,
  gcTime = Infinity,
  historyState = null,
  initialQuery = '',
  delayedQuery,
  failOnce,
}: CatalogOptions = {}) {
  const initial = { q: initialQuery, page: initialQuery ? 1 : 2 };
  const dom = setupDom(
    'http://localhost/en/catalog?' +
      (initialQuery ? new URLSearchParams({ q: initialQuery }) : 'page=2')
  );
  history.replaceState(historyState, '');
  const late = Promise.withResolvers<Response>();
  disposers.push(() => {
    late.resolve(Response.json(list('')));
  });
  let failRefresh = false;
  const calls: string[] = [];
  const request = spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (input: RequestInfo | URL) => {
        const q = new URL(String(input)).searchParams.get('q') ?? '';
        calls.push(q);
        if (failRefresh) {
          failRefresh = false;
          return new Response('bad', { status: 400 });
        }
        if (q === delayedQuery) return late.promise;
        if (q === failOnce && calls.filter((value) => value === q).length === 1)
          return new Response('bad', { status: 400 });
        return Response.json(list(q === failOnce ? '' : q || 'Initial', total));
      },
      { preconnect: fetch.preconnect }
    )
  );
  disposers.push(() => {
    request.mockRestore();
  });
  // React DOM must see this test's window when it first loads.
  const { render, cleanup, act, fireEvent } = await import('@testing-library/react/pure');
  const { default: userEvent } = await import('@testing-library/user-event');
  const { NextIntlClientProvider } = await import('next-intl');
  const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query');
  const { TooltipProvider } = await import('@/shared/components/ui/tooltip');
  const { Catalog } = await import('./catalog');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime } },
  });
  const clock = install({ toFake: ['setTimeout', 'clearTimeout'] });
  let fake = true;
  function realTime() {
    if (fake) clock.uninstall();
    fake = false;
  }
  disposers.push(
    realTime,
    async () => {
      await client.cancelQueries();
      client.clear();
    },
    cleanup
  );
  const user = userEvent.setup({ document: dom.window.document });
  const tree = (
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <Catalog initial={initial} locale="en" />
        </TooltipProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  const container = document.body.appendChild(document.createElement('div'));
  if (earlyInput !== undefined) {
    const { renderToString } = await import('react-dom/server');
    container.innerHTML = renderToString(tree);
    const field = container.querySelector('input');
    if (!field) throw new Error('Missing SSR search field');
    field.value = earlyInput;
    field.focus();
  }
  const view = render(tree, {
    container,
    hydrate: earlyInput !== undefined,
    reactStrictMode: earlyInput !== undefined,
  });
  async function advance(ms: number) {
    await act(async () => {
      await clock.tickAsync(ms);
      await clock.tickAsync(0);
    });
  }
  await advance(0);
  const input = view.getByRole('textbox');
  function change(value: string) {
    fireEvent.change(input, { target: { value } });
  }
  return {
    view,
    input,
    calls,
    change,
    fireEvent,
    advance,
    async refreshWithError() {
      failRefresh = true;
      await act(async () => {
        await client.invalidateQueries();
      });
      await advance(1);
    },
    resolveLate(genus: string) {
      late.resolve(Response.json(list(genus)));
    },
    async retry() {
      // RTL detects Sinon timers as Jest timers. Restore native timers for user-event.
      realTime();
      await user.click(view.getByRole('button', { name: messages.Catalog.retry }));
    },
  };
}
