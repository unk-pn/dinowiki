import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import en from '../src/i18n/messages/en.json';
import ru from '../src/i18n/messages/ru.json';
import { expect, test } from './browser';

const pagination = { en: en.Catalog.pagination, ru: ru.Catalog.pagination };

async function measure(page: Page, locale: keyof typeof pagination) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const targets = {
    heading: page.getByRole('heading', { level: 1 }),
    search: page.getByRole('textbox'),
    first: page.getByText('Aardonyx', { exact: true }),
    neighbor: page.getByText('Abditosaurus', { exact: true }),
    credit: page.getByText(/Mbonnan1/),
    next: page.getByRole('navigation', {
      name: pagination[locale],
      exact: true,
    }),
  };
  return Promise.all(
    Object.entries(targets).map(async ([name, target]) => {
      const box = await target.boundingBox();
      if (!box) throw new Error('No geometry for ' + name);
      return { name, ...box };
    })
  );
}
for (const outcome of ['loaded', 'failed']) {
  test('preserves geometry when the first illustration is ' + outcome, async ({ page }) => {
    const release = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    await page.route('**/genera/aardonyx-*.webp', async (route) => {
      started.resolve();
      await release.promise;
      if (outcome === 'loaded') await route.fallback();
      else await route.abort();
    });
    await page.goto('/en/catalog', { waitUntil: 'domcontentloaded' });
    await started.promise;
    await expect(page.getByRole('button', { name: /Switch to/ })).toBeEnabled();
    const before = await measure(page, 'en').finally(() => release.resolve());
    const card = page.getByRole('link', { name: /Aardonyx/ });
    await expect(card).toHaveCount(1);
    const image = card.locator('img');
    if (outcome === 'failed')
      await expect(card.getByText('Illustration unavailable')).toBeVisible();
    else
      await image.evaluate(async (element) => {
        if (element instanceof HTMLImageElement) await element.decode();
      });
    const after = await measure(page, 'en');
    for (const [index, box] of before.entries()) {
      const measured = after[index];
      if (!measured || measured.name !== box.name)
        throw new Error('Missing matching measurement for ' + box.name);
      for (const property of ['x', 'y', 'width', 'height'] as const)
        expect(
          Math.abs(measured[property] - box[property]),
          box.name + ' ' + property
        ).toBeLessThanOrEqual(1);
    }
    await page.unroute('**/genera/aardonyx-*.webp');
    const input = page.getByRole('textbox');
    await input.fill('Tyranno');
    await expect(card).toHaveCount(0);
    await input.fill('');
    await expect
      .poll(() => image.evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0))
      .toBe(true);
  });
}
for (const locale of ['en', 'ru'] as const) {
  test('records stable catalog geometry for ' + locale, async ({ page, browser }) => {
    const output = process.env.DINO_BASELINES;
    if (output) await mkdir(output, { recursive: true });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto('/' + locale + '/catalog');
        await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme));
        await expect(page.getByText('Aardonyx', { exact: true })).toBeVisible();
        await page
          .locator('main img')
          .first()
          .evaluate(async (el) => {
            if (el instanceof HTMLImageElement) await el.decode();
          });
        const boxes = await measure(page, locale);
        for (const box of boxes) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
        }
        if (output) {
          const file = join(output, [locale, width, colorScheme].join('-'));
          await page.screenshot({
            path: file + '.png',
            animations: 'disabled',
          });
          await writeFile(
            file + '.json',
            JSON.stringify(
              {
                revision: process.env.GITHUB_SHA,
                chromium: browser.version(),
                locale,
                width,
                height: 800,
                colorScheme,
                dpr: await page.evaluate(() => devicePixelRatio),
                boxes,
              },
              null,
              2
            )
          );
        }
      }
    }
  });
}

test('keeps the search icon at 18px when the root font changes', async ({ page }) => {
  await page.goto('/en/catalog');
  const input = page.getByRole('textbox');
  await expect(input).toHaveCSS('min-height', '44px');
  await expect(input).toHaveCSS('padding-inline-start', '40px');
  await expect(input).toHaveCSS('padding-inline-end', '44px');
  const icon = page.locator('svg:has(+ #catalog-search)');
  for (const size of [16, 20]) {
    await page.locator('html').evaluate((root, px) => {
      root.style.fontSize = px + 'px';
    }, size);
    await expect(icon).toHaveCSS('width', '18px');
    await expect(icon).toHaveCSS('height', '18px');
  }
});
