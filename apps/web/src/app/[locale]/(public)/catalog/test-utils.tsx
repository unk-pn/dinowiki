import { install } from '@sinonjs/fake-timers';
import { afterEach, spyOn } from 'bun:test';
import { JSDOM } from 'jsdom';
import type { ListGeneraResponse } from '@dinowiki/contracts';
import messages from '@/i18n/messages/en.json';

function list(genus: string) {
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
    total: genus ? 1 : 0,
  } satisfies ListGeneraResponse;
}

interface CatalogOptions {
  initialQuery?: string;
  delayedQuery?: string;
  failOnce?: string;
}

const disposers: Array<() => void | Promise<void>> = [];
afterEach(async () => {
  const errors: unknown[] = [];
  for (const dispose of disposers.splice(0).reverse()) {
    try {
      await dispose();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length) throw new AggregateError(errors, 'Catalog cleanup failed');
});

export async function renderCatalog({
  initialQuery = '',
  delayedQuery,
  failOnce,
}: CatalogOptions = {}) {
  const initial = { q: initialQuery, page: initialQuery ? 1 : 2 };
  const dom = new JSDOM('<body/>', {
    url:
      'http://localhost/en/catalog?' +
      (initialQuery ? new URLSearchParams({ q: initialQuery }) : 'page=2'),
    pretendToBeVisual: true,
  });
  const previous = new Map<string, PropertyDescriptor | undefined>();
  disposers.push(() => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    dom.window.close();
  });
  for (const key of [
    'window',
    'scrollY',
    'document',
    'location',
    'history',
    'HTMLElement',
    'HTMLInputElement',
    'Node',
    'Element',
    'MutationObserver',
    'CustomEvent',
    'getComputedStyle',
    'addEventListener',
    'removeEventListener',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ]) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const value = Reflect.get(dom.window, key);
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value:
        typeof value === 'function' && /^[a-z]/.test(key)
          ? value.bind(dom.window)
          : value,
    });
  }
  const origin = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = 'http://127.0.0.1:5000';
  const late = Promise.withResolvers<Response>();
  disposers.push(() => {
    late.resolve(Response.json(list('')));
    if (origin === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = origin;
  });
  const calls: string[] = [];
  const request = spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
      async (input: RequestInfo | URL) => {
        const q = new URL(String(input)).searchParams.get('q') ?? '';
        calls.push(q);
        if (q === delayedQuery) return late.promise;
        if (q === failOnce && calls.filter((value) => value === q).length === 1)
          return new Response('bad', { status: 400 });
        return Response.json(list(q === failOnce ? '' : q || 'Initial'));
      },
      { preconnect: fetch.preconnect }
    )
  );
  disposers.push(() => {
    request.mockRestore();
  });
  // React DOM must see this test's window when it first loads.
  const { render, cleanup, act, fireEvent } =
    await import('@testing-library/react/pure');
  const { default: userEvent } = await import('@testing-library/user-event');
  const { NextIntlClientProvider } = await import('next-intl');
  const { QueryClient, QueryClientProvider } =
    await import('@tanstack/react-query');
  const { TooltipProvider } = await import('@/components/ui/tooltip');
  const { Catalog } = await import('./catalog');
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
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
  const view = render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <Catalog initial={initial} locale="en" />
        </TooltipProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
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
    resolveLate(genus: string) {
      late.resolve(Response.json(list(genus)));
    },
    async retry() {
      // RTL detects Sinon timers as Jest timers. Restore native timers for user-event.
      realTime();
      await user.click(
        view.getByRole('button', { name: messages.Catalog.retry })
      );
    },
  };
}
