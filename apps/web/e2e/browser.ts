import { test as base, expect, type Page } from '@playwright/test';
import { api, web } from './origins';
export { expect };
export const test = base.extend({
  page: async ({ page }, run) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        /hydrat|Minified React error/i.test(message.text())
      )
        errors.push(message.text());
    });
    await page.context().route('**/*', (route) => {
      const url = route.request().url();
      if ([api, web].includes(new URL(url).origin)) return route.continue();
      errors.push(url);
      return route.abort();
    });
    await run(page);
    expect(errors).toEqual([]);
  },
});
export async function ready(page: Page, path = '/en/catalog') {
  await page.goto(path);
  await expect(
    page.getByRole('button', { name: /Switch to|Включить/ })
  ).toBeEnabled();
  if (new URL(page.url()).pathname.endsWith('/catalog')) {
    // The shell can hydrate before the catalog initializes its history entry.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const state: unknown = history.state;
          return (
            state !== null &&
            typeof state === 'object' &&
            'dinowikiCatalogEntry' in state &&
            typeof state.dinowikiCatalogEntry === 'string'
          );
        })
      )
      .toBe(true);
  }
}
