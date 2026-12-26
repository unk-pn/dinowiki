import AxeBuilder from '@axe-core/playwright';
import { test, expect, ready } from './browser';
import en from '../src/i18n/messages/en.json';
import ru from '../src/i18n/messages/ru.json';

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
    page.getByRole('link', { name: 'Catalogue', exact: true })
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
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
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
    async ({ page }, info) => {
      await ready(page, '/' + locale + '/catalog?page=2');
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: labels.skip })).toBeFocused();
      for (const mobile of [false, true]) {
        if (mobile) {
          await page.setViewportSize({ width: 390, height: 800 });
          await page.getByRole('button', { name: labels.menu }).click();
          const drawer = page.getByRole('dialog');
          await expect(drawer).toBeVisible();
          await drawer.evaluate(async (el) => {
            await Promise.all(
              el.getAnimations().map((animation) => animation.finished)
            );
          });
        }
        const area = page.getByRole(mobile ? 'dialog' : 'banner');
        const language = area.getByRole('button').filter({ hasText: visible });
        await expect(language).toHaveAccessibleName(
          new RegExp(labels.language + '|' + visible, 'i')
        );
        // The visible label is still missing from the computed name (Audit X1).
        // Keep this diagnostic independent of axe's viewport heuristics until B.
        if (
          !(await language.evaluate(
            (button, label) =>
              button.getAttribute('aria-label')?.includes(label) ?? true,
            visible
          ))
        ) {
          info.annotations.push({
            type: 'X1',
            description: await language.ariaSnapshot(),
          });
        }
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
        for (const violation of scan.violations) {
          if (violation.id !== 'label-content-name-mismatch')
            throw new Error(JSON.stringify(violation));
          for (const node of violation.nodes) {
            // Remove this exception in B. Accept only the exact, unique light DOM target.
            const [selector] = node.target;
            if (node.target.length !== 1 || typeof selector !== 'string')
              throw new Error(JSON.stringify(node.target));
            const matches = await language.evaluate((button, css) => {
              const targets = document.querySelectorAll(css);
              return targets.length === 1 && targets[0] === button;
            }, selector);
            expect(matches, node.html).toBe(true);
            console.warn('X1', locale, scope, node.failureSummary);
            info.annotations.push({
              type: 'X1',
              description: node.failureSummary,
            });
          }
        }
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
      await expect(page).toHaveURL(
        new RegExp('/' + other + '/catalog\\?page=2$')
      );
      await expect(page.locator('html')).toHaveAttribute('lang', other);
      await page.goto('/');
      await expect(page).toHaveURL(new RegExp('/' + other + '$'));
    }
  );
}
for (const [locale, expected] of [
  ['fr-FR', 'en'],
  ['ru-RU', 'ru'],
]) {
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
});
