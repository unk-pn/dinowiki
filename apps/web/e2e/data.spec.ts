import { test, expect, ready } from './browser';
for (const path of ['/en/catalog', '/en/catalog/Aardonyx']) {
  test(
    'renders ' +
      path +
      ' with system theme before interaction and reuses fresh data',
    async ({ page, browserName }) => {
      // WebKit can defer the streamed HTML reveal frame until blocked scripts load.
      if (browserName === 'webkit') await page.clock.install();
      await page.emulateMedia({ colorScheme: 'dark' });
      const requests: string[] = [];
      page.on('request', (req) => {
        if (req.url().includes('/api/paleo/')) requests.push(req.url());
      });
      const scripts = Promise.withResolvers<void>();
      await page.route('**/*.js*', async (route) => {
        await scripts.promise;
        await route.fallback();
      });
      try {
        const response = await page.goto(path, { waitUntil: 'commit' });
        expect(response?.status()).toBe(200);
        await expect(
          page.getByText('Aardonyx', { exact: true }).first()
        ).toBeVisible();
        await expect(page.locator('html')).toHaveClass(/dark/);
        await expect(
          page.getByRole('button', { name: 'Theme', exact: true })
        ).toBeDisabled();
      } finally {
        scripts.resolve();
      }
      const toggle = page.getByRole('button', {
        name: 'Switch to light theme',
      });
      await expect(toggle).toBeEnabled();
      await toggle.click();
      await expect(page.locator('html')).toHaveClass(/light/);
      expect(requests).toEqual([]);
    }
  );
}
test('recovers in the browser after failed server prefetch', async ({
  page,
}) => {
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/paleo/genera?') && r.ok()
  );
  await ready(page, '/en/catalog?q=Aardonyx');
  expect(new URL((await response).url()).searchParams.get('lang')).toBe('en');
  await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
});
test('returns real 404 for missing genus and production demo', async ({
  request,
}) => {
  for (const path of [
    '/en/catalog/NoSuchGenus',
    '/ru/dev/design-system',
    '/en/dev/design-system',
  ])
    expect((await request.get(path)).status()).toBe(404);
});
for (const status of [400, 404, 503, 'network'] as const) {
  test('limits retries on ' + status, async ({ page }) => {
    await ready(page);
    let attempts = 0;
    await page.route('**/api/paleo/genera?*', (route) => {
      attempts++;
      return status === 'network'
        ? route.abort()
        : route.fulfill({ status, body: '<html>' });
    });
    await page.getByRole('textbox').fill('Missing');
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Could not load data.'
    );
    expect(attempts).toBe(status === 503 || status === 'network' ? 2 : 1);
    await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
  });
}

for (const locale of ['en', 'ru']) {
  test('retains preview on failed refresh in ' + locale, async ({ page }) => {
    await ready(page, '/' + locale);
    const article = page.getByRole('article');
    const description = article.locator('p.whitespace-pre-line');
    await expect(description).toBeVisible();
    const text = await description.innerText();
    await page.route(
      '**/genera/Therizinosaurus?lang=' + locale,
      (route) =>
        route.fulfill({
          status: 404,
          json: { error: { code: 'not_found', message: 'Missing' } },
        }),
      { times: 1 }
    );
    const refresh = article.getByRole('button');
    await refresh.click();
    await expect(article.getByRole('alert')).toContainText('Therizinosaurus');
    await expect(description).toHaveText(text);
    await refresh.click();
    await expect(article.getByRole('alert')).toHaveCount(0);
  });
}
