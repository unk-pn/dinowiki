import { expect, ready, test } from './browser';
for (const path of ['/en/catalog', '/en/catalog/Aardonyx']) {
  test(
    'renders ' + path + ' with system theme before interaction and reuses fresh data',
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
        await expect(page.getByText('Aardonyx', { exact: true }).first()).toBeVisible();
        await expect(page.locator('html')).toHaveClass(/dark/);
        await expect(page.getByRole('button', { name: 'Theme', exact: true })).toBeDisabled();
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
test('recovers in the browser after failed server prefetch', async ({ page }) => {
  const response = page.waitForResponse((r) => r.url().includes('/api/paleo/genera?') && r.ok());
  await ready(page, '/en/catalog?q=Aardonyx');
  expect(new URL((await response).url()).searchParams.get('lang')).toBe('en');
  await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
});
test('returns real 404 for missing genus and production demo', async ({ request }) => {
  for (const path of ['/en/catalog/NoSuchGenus', '/ru/dev/design-system', '/en/dev/design-system'])
    expect((await request.get(path)).status()).toBe(404);
});
for (const status of [400, 404, 500, 503, 'network'] as const) {
  test('limits retries on ' + status, async ({ page }) => {
    await ready(page);
    let attempts = 0;
    await page.route('**/api/paleo/genera?*', (route) => {
      attempts++;
      return status === 'network' ? route.abort() : route.fulfill({ status, body: '<html>' });
    });
    await page.getByRole('textbox').fill('Missing');
    await expect(page.getByRole('main').getByRole('alert')).toHaveText('Could not load data.');
    expect(attempts).toBe(status === 500 || status === 503 || status === 'network' ? 2 : 1);
    await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
  });
}

for (const locale of ['en', 'ru']) {
  test('retains preview on failed refresh in ' + locale, async ({ page }) => {
    await ready(page, '/' + locale);
    const article = page.getByRole('article');
    const genus = await article.getAttribute('data-genus');
    if (!genus) throw new Error('Missing daily genus');
    const description = article.locator('[data-fact]');
    await expect(description).toBeVisible();
    const text = await description.innerText();
    await page.route(
      '**/genera/' + genus + '?lang=' + locale,
      (route) =>
        route.fulfill({
          status: 404,
          json: { error: { code: 'not_found', message: 'Missing' } },
        }),
      { times: 1 }
    );
    const retry = article.getByRole('button', {
      name: locale === 'ru' ? 'Повторить' : 'Try again',
    });
    async function refocusAfterExpiry() {
      const now = await page.evaluate(() => Date.now());
      await page.clock.setFixedTime(new Date(now + 16 * 60_000));
      await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
    }
    await refocusAfterExpiry();
    await expect(article.getByRole('alert')).toContainText(genus);
    await expect(description).toHaveText(text);
    await retry.click();
    await expect(article.getByRole('alert')).toHaveCount(0);
    await page.route(
      '**/genera/' + genus + '?lang=' + locale,
      (route) => route.fulfill({ json: { internal: 'private-marker' } }),
      { times: 1 }
    );
    await refocusAfterExpiry();
    await expect(article.getByRole('alert')).toHaveText(
      locale === 'en'
        ? 'Could not load data from the service.'
        : 'Не удалось загрузить данные из сервиса.'
    );
    await expect(description).toHaveText(text);
    await retry.click();
    await expect(article.getByRole('alert')).toHaveCount(0);
  });
}

test('rejects invalid SSR data and recovers after hydration', async ({ page }) => {
  const response = page.waitForResponse((r) => r.url().includes('/api/paleo/genera?') && r.ok());
  const document = await page.goto('/en/catalog?q=Aardony');
  expect(await document?.text()).not.toContain('private-marker');
  await response;
  await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
});

test('malformed 404 is not a missing genus in proxy, SSR or browser', async ({ page }) => {
  await page.route('**/genera/InvalidEnvelope?*', (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'not_found', message: 'private-marker' }, internal: true },
    })
  );
  const document = await page.goto('/en/catalog/InvalidEnvelope');
  expect(document?.status()).toBe(200);
  expect(await document?.text()).not.toContain('private-marker');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Could not load data.');
});

for (const locale of ['en', 'ru']) {
  test.describe('invalid response in ' + locale, () => {
    test.use({ hasTouch: true, reducedMotion: 'reduce' });
    test('keeps results and recovers manually after JSON and schema failures', async ({ page }) => {
      await ready(page, '/' + locale + '/catalog');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addStyleTag({
        content: '* { animation: none !important; transition: none !important }',
      });
      let attempts = 0;
      await page.route('**/api/paleo/genera?*', (route) => {
        attempts++;
        if (attempts === 1) return route.fulfill({ body: '{private-marker' });
        if (attempts === 2) return route.fulfill({ json: { internal: 'private-marker' } });
        return route.continue();
      });
      const main = page.getByRole('main');
      const retry = main.getByRole('button', { name: locale === 'en' ? 'Try again' : 'Повторить' });
      await page.getByRole('textbox').fill('Therizinosaurus');
      for (let i = 1; i <= 2; i++) {
        await expect(main.getByRole('alert')).toHaveText(
          locale === 'en' ? 'Could not load data.' : 'Не удалось загрузить данные.'
        );
        await expect(main.getByText('Aardonyx', { exact: true }).first()).toBeVisible();
        expect(attempts).toBe(i);
        if (i === 1) {
          const next = page.waitForResponse((r) => r.url().includes('/api/paleo/genera?'));
          await retry.press('Enter');
          await next;
        } else await retry.tap();
      }
      await expect(main.getByRole('alert')).toHaveCount(0);
      await expect(main.getByText('Therizinosaurus', { exact: true }).first()).toBeVisible();
      expect(attempts).toBe(3);
    });
  });
}
