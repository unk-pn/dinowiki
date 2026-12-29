import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import en from '../src/i18n/messages/en.json';
import ru from '../src/i18n/messages/ru.json';
import { expect, ready, test } from './browser';

async function pauseSearchClock(page: Page) {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
}

test('restores refinements, pagination, reading position and draft on history traversal', async ({
  page,
}) => {
  await ready(page);
  const input = page.getByRole('textbox');
  await input.fill('Aard');
  await expect(page).toHaveURL(/q=Aard$/);
  await input.fill('saurus');
  await expect(page).toHaveURL(/q=saurus$/);
  await page.goBack();
  await expect(input).toHaveValue('');
  await page.goForward();
  await expect(input).toHaveValue('saurus');
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(/q=saurus&page=2$/);
  await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/q=saurus$/);
  await page.goForward();
  await expect(page).toHaveURL(/page=2$/);
  await ready(page);
  const card = page.getByRole('link', { name: /Adasaurus/ });
  await card.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await card.click();
  await expect(page.getByRole('heading', { name: 'Adasaurus' })).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Catalogue', exact: true })
  ).toHaveAttribute('aria-current', /page|location/);
  await page.goBack();
  await expect(card).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, 0);
});
test('keeps unavailable page until explicit return and cancels pending search on departure', async ({
  page,
}) => {
  await ready(page, '/en/catalog?q=saurus&page=9999');
  await expect(page.getByText('Page unavailable')).toBeVisible();
  await expect(page).toHaveURL(/page=9999$/);
  await page.getByRole('link', { name: 'First page' }).click();
  await expect(page).toHaveURL(/q=saurus$/);
  await expect(page.getByRole('link', { name: 'Next' })).toBeVisible();
  await pauseSearchClock(page);
  await page.getByRole('textbox').fill('Tyranno');
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.clock.runFor(500);
  await expect(page).toHaveURL(/\/en$/);
});
for (const locale of ['en', 'ru'] as const) {
  const labels = locale === 'en' ? en.Shell : ru.Shell;
  const visible = locale === 'en' ? 'English' : 'Русский';
  test(
    'exposes keyboard navigation and a localized language control in ' + locale,
    async ({ page, browserName }) => {
      await ready(page, '/' + locale + '/catalog?page=2');
      // macOS WebKit includes links in the tab order with Option+Tab.
      const tabLinks = browserName === 'webkit' && process.platform === 'darwin';
      await page.keyboard.press(tabLinks ? 'Alt+Tab' : 'Tab');
      await expect(page.getByRole('link', { name: labels.skip })).toBeFocused();
      for (const mobile of [false, true]) {
        if (mobile) {
          await page.setViewportSize({ width: 390, height: 800 });
          await page.getByRole('button', { name: labels.menu }).click();
          const drawer = page.getByRole('dialog');
          await expect(drawer).toBeVisible();
          await drawer.evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((animation) => animation.finished));
          });
        }
        const area = page.getByRole(mobile ? 'dialog' : 'banner');
        const language = area.getByRole('button').filter({ hasText: visible });
        await expect.soft(language).toHaveAccessibleName(new RegExp(visible), { timeout: 750 });
        await expect(language).toHaveAccessibleName(new RegExp(labels.language));
        const scope = mobile ? '[role="dialog"]' : 'header';
        const scan = await new AxeBuilder({ page })
          .include(scope)
          .withRules([
            'button-name',
            'link-name',
            'aria-valid-attr-value',
            'aria-required-attr',
            'label-content-name-mismatch',
          ])
          .analyze();
        expect.soft(scan.violations).toEqual([]);
        await language.focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menu')).toBeVisible();
        if (!mobile) {
          await page.keyboard.press('Escape');
          await expect(language).toBeFocused();
        } else
          await page
            .getByRole('menuitem', {
              name: locale === 'en' ? 'Русский' : 'English',
            })
            .click();
      }
      const other = locale === 'en' ? 'ru' : 'en';
      await expect(page).toHaveURL(new RegExp('/' + other + '/catalog\\?page=2$'));
      await expect(page.locator('html')).toHaveAttribute('lang', other);
      await page.goto('/');
      await expect(page).toHaveURL(new RegExp('/' + other + '$'));
    }
  );
}
for (const [locale, expected] of [
  ['fr-FR', 'en'],
  ['ru-RU', 'ru'],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test('selects browser locale or fallback', async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL(new RegExp('/' + expected + '$'));
    });
  });
}
test('preserves canonical genus and falls back to English for untranslated content', async ({
  page,
}) => {
  await ready(page, '/en/catalog/Achillesaurus');
  const description = page
    .getByRole('article')
    .locator('p')
    .filter({ hasText: /Achillesaurus/ })
    .last();
  const text = await description.innerText();
  await page.getByRole('button').filter({ hasText: 'English' }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/\/ru\/catalog\/Achillesaurus$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.getByRole('article')).toContainText(text);
  await expect(page).toHaveTitle('Achillesaurus — Каталог — DinoWiki');
});

for (const action of ['new tab', 'prevented', 'slow departure']) {
  test('pending search with ' + action, async ({ page }) => {
    await ready(page);
    const input = page.getByRole('textbox');
    await input.fill('Aard');
    await expect(page).toHaveURL(/q=Aard$/);
    const card = page.getByRole('link', { name: /Aardonyx/ });
    await expect(card).toBeVisible();
    await pauseSearchClock(page);
    await input.fill('Tyranno');
    if (action === 'slow departure') {
      const release = Promise.withResolvers<void>();
      const started = page.waitForRequest('**/catalog/Aardonyx*');
      await page.route('**/catalog/Aardonyx*', async (route) => {
        await release.promise;
        await route.continue();
      });
      try {
        await card.press('Enter');
        await started;
        await page.clock.runFor(500);
        expect(new URL(page.url()).search).toBe('?q=Aard');
      } finally {
        release.resolve();
        await page.clock.resume();
      }
      await expect(page).toHaveURL(/\/Aardonyx$/);
      await page.goBack();
      await expect(input).toHaveValue('Aard');
      await expect(page).toHaveURL(/q=Aard$/);
      await page.goForward();
      await expect(page).toHaveURL(/\/Aardonyx$/);
      return;
    }
    if (action === 'new tab') {
      const popup = page.context().waitForEvent('page', { timeout: 5000 });
      await card.click({ modifiers: ['ControlOrMeta'] });
      const other = await popup;
      await expect(other).toHaveURL(/\/Aardonyx$/);
      await other.close();
    } else {
      await card.evaluate((el) =>
        el.addEventListener('click', (e) => e.preventDefault(), { once: true })
      );
      await card.click();
    }
    await page.clock.runFor(299);
    expect(new URL(page.url()).search).toBe('?q=Aard');
    await page.clock.runFor(1);
    expect(new URL(page.url()).search).toBe('?q=Tyranno');
    await page.clock.resume();
    await expect(input).toHaveValue('Tyranno');
    await expect(page.getByRole('link', { name: /Tyrannosaurus/ }).first()).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/catalog$/);
    await page.goForward();
    await expect(input).toHaveValue('Tyranno');
  });
}

for (const locale of ['en', 'ru'] as const) {
  const labels = locale === 'en' ? en.Shell : ru.Shell;
  test('localized tab titles in ' + locale, async ({ page }) => {
    const home = '/' + locale;
    const catalog = home + '/catalog';
    const record = catalog + '/Aardonyx';
    const title = labels.catalog + ' — DinoWiki';
    for (const [path, expected] of [
      [record, 'Aardonyx — ' + title],
      [catalog, title],
      [home, labels.home + ' — DinoWiki'],
    ] as const) {
      await ready(page, path);
      await expect.soft(page).toHaveTitle(expected, { timeout: 1500 });
    }
    await page.getByRole('link', { name: labels.catalog, exact: true }).click();
    await expect(page).toHaveTitle(title);
    await page.getByRole('link', { name: /Aardonyx/ }).click();
    await expect(page).toHaveTitle('Aardonyx — ' + title);
    await page.goBack();
    await expect(page).toHaveTitle(title);
    await page.goForward();
    await expect(page).toHaveTitle('Aardonyx — ' + title);
  });
}

test('keeps a pending search when clicking the current catalog URL', async ({ page }) => {
  await ready(page);
  await pauseSearchClock(page);
  await page.getByRole('textbox').fill('Tyranno');
  await page.getByRole('link', { name: 'Catalogue', exact: true }).click();
  await page.clock.runFor(300);
  expect(new URL(page.url()).search).toBe('?q=Tyranno');
  await page.clock.resume();
  await expect(page.getByRole('link', { name: /Tyrannosaurus/ }).first()).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveValue('Tyranno');
});

test('keeps shell focus and the applied query across layout and locale changes', async ({
  page,
  browserName,
}) => {
  await ready(page, '/en/catalog?q=saurus&page=2');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Catalogue' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(header.getByRole('link', { name: 'Home', exact: true })).not.toHaveAttribute(
    'aria-current'
  );
  const tabLinks = browserName === 'webkit' && process.platform === 'darwin';
  await page.keyboard.press(tabLinks ? 'Alt+Tab' : 'Tab');
  await expect(page.getByRole('link', { name: en.Shell.skip })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await header.getByRole('button', { name: /English/ }).click();
  await page.setViewportSize({ width: 1023, height: 420 });
  const menu = page.getByRole('button', { name: 'Open menu' });
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /English/ })
    .click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/\/ru\/catalog\?q=saurus&page=2$/);
  await expect(page.getByRole('textbox')).toHaveValue('saurus');
});
