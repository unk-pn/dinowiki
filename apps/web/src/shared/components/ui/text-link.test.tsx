import { afterEach, expect, test } from 'bun:test';

import { cleanupDom, disposers, setupDom } from '@/shared/testing/test-utils';

afterEach(cleanupDom);

for (const locale of ['en', 'ru']) {
  test('localizes only application paths in ' + locale, async () => {
    setupDom('http://localhost/' + locale + '/catalog/Example');
    const { cleanup, render } = await import('@testing-library/react/pure');
    const { NextIntlClientProvider } = await import('next-intl');
    const { TextLink } = await import('./text-link');
    disposers.push(cleanup);
    const path = '/evolution?genus=Example#tree';
    const native = ['#type', '?tab=time', 'https://example.org/', '//example.org/image'];
    const view = render(
      <NextIntlClientProvider locale={locale} messages={{}} timeZone="UTC">
        <TextLink href={path} prefetch={false}>
          Tree
        </TextLink>
        {native.map((href) => (
          <TextLink key={href} href={href}>
            {href}
          </TextLink>
        ))}
      </NextIntlClientProvider>
    );
    expect(view.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/' + locale + path,
      ...native,
    ]);
  });
}
