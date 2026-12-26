import { expect, spyOn, test } from 'bun:test';
import en from '@/i18n/messages/en.json';
import ru from '@/i18n/messages/ru.json';
import { disposers, setupDom } from './test-utils';

for (const locale of ['en', 'ru'] as const) {
  for (const genus of ['Therizinosaurus', 'Aardonyx']) {
    test(
      'names ' + genus + ' while loading and on first 404 in ' + locale,
      async () => {
        setupDom('http://localhost/' + locale);
        const { render, cleanup } = await import('@testing-library/react/pure');
        const { NextIntlClientProvider } = await import('next-intl');
        const { QueryClient, QueryClientProvider } =
          await import('@tanstack/react-query');
        const { DinoPreview } = await import('./dino-preview');
        const client = new QueryClient({
          defaultOptions: { queries: { retry: false, gcTime: Infinity } },
        });
        const response = Promise.withResolvers<Response>();
        const request = spyOn(globalThis, 'fetch').mockImplementation(
          Object.assign(() => response.promise, {
            preconnect: fetch.preconnect,
          })
        );
        disposers.push(
          () => {
            request.mockRestore();
          },
          () => client.clear(),
          cleanup
        );
        const view = render(
          <NextIntlClientProvider
            locale={locale}
            messages={locale === 'en' ? en : ru}
            timeZone="UTC"
          >
            <QueryClientProvider client={client}>
              <DinoPreview locale={locale} genus={genus} />
            </QueryClientProvider>
          </NextIntlClientProvider>
        );
        const loading = view.getByRole('status').textContent;
        response.resolve(
          Response.json(
            { error: { code: 'not_found', message: 'Missing' } },
            { status: 404 }
          )
        );
        const error = (await view.findByRole('alert')).textContent;
        expect([loading, error]).toEqual(
          locale === 'en'
            ? ['Loading ' + genus + '…', genus + ' is unavailable.']
            : [
                'Загружаем данные о ' + genus + '…',
                'Данные о ' + genus + ' недоступны.',
              ]
        );
      }
    );
  }
}
