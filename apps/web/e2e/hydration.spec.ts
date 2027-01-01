import type { CDPSession, Page } from '@playwright/test';

import en from '../src/i18n/messages/en.json';
import ru from '../src/i18n/messages/ru.json';
import { expect, ready, test } from './browser';

function connected(page: Page) {
  return page.evaluate(() => {
    const state: unknown = history.state;
    return !!state && typeof state === 'object' && 'dinowikiCatalogEntry' in state;
  });
}

interface EarlyOptions {
  composing?: boolean;
  ime?: CDPSession | undefined;
  touch?: boolean;
  previousPage?: boolean;
  disabledMotion?: boolean;
}

async function openEarly(page: Page, path: string, value?: string, options: EarlyOptions = {}) {
  const requests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname !== '/api/paleo/genera') return;
    const params = url.searchParams;
    requests.push(
      [request.method(), params.get('lang'), params.get('q'), params.get('page')].join(':')
    );
  });
  const scripts = Promise.withResolvers<void>();
  await page.clock.install();
  await page.route('**/*.js*', async (route) => {
    await scripts.promise;
    await route.fallback();
  });
  const input = page.locator('#catalog-search');
  let length: number;
  let rect;
  try {
    await page.goto(path, { waitUntil: 'commit' });
    await expect(input).toBeEditable();
    if (options.previousPage) {
      await page.evaluate(() => {
        const original = location.href;
        history.replaceState(null, '', '?page=2');
        history.pushState(null, '', original);
      });
    }
    if (options.disabledMotion)
      await page.addStyleTag({
        content:
          '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}',
      });
    if (options.touch) await input.tap();
    else await input.focus();
    if (value !== undefined) {
      await input.selectText();
      if (options.ime) {
        await options.ime.send('Input.imeSetComposition', {
          text: value,
          selectionStart: value.length,
          selectionEnd: value.length,
        });
      } else {
        if (options.composing) await input.dispatchEvent('compositionstart');
        if (value) await input.pressSequentially(value);
        else await input.press('Backspace');
      }
      await expect(input).toHaveValue(value);
    }
    rect = await input.boundingBox();
    await page.clock.pauseAt(new Date(Date.now() + 60000));
    expect(await connected(page)).toBe(false);
    length = await page.evaluate(() => history.length);
  } finally {
    scripts.resolve();
  }
  await expect.poll(() => connected(page)).toBe(true);
  return { input, requests, length, rect };
}

for (const locale of ['en', 'ru'] as const) {
  const path = '/' + locale + '/catalog';
  const { Catalog: labels, Pagination: pagination } = locale === 'en' ? en : ru;
  const first = 'a[href="' + path + '/Aardonyx"]';
  const result = 'li:first-child > a[href="' + path + '/Tyrannomimus"]';

  test('control after ready ' + locale, async ({ page }) => {
    await ready(page, path);
    await page.getByRole('textbox').fill('Tyranno');
    await expect(page).toHaveURL(path + '?q=Tyranno');
    await expect(page.locator(result)).toBeVisible();
  });

  test('H1 early search ' + locale, async ({ page }) => {
    const gate = Promise.withResolvers<void>();
    await page.route('**/api/paleo/genera?*', async (route) => {
      await gate.promise;
      await route.fallback();
    });
    const { input, requests, length } = await openEarly(page, path, 'Tyranno');
    try {
      await page.clock.runFor(299);
      await expect(input).toHaveValue('Tyranno', { timeout: 1000 });
      await expect(input).toBeFocused();
      await expect(input).toHaveJSProperty('selectionStart', 7);
      await expect(input).toHaveJSProperty('selectionEnd', 7);
      await expect(page.getByRole('button', { name: labels.clear })).toBeVisible();
      await expect(page).toHaveURL(path);
      expect(requests).toEqual([]);
      await page.clock.runFor(1);
      await expect(page).toHaveURL(path + '?q=Tyranno');
      await expect(page.locator(first)).toBeVisible();
      await expect(page.getByRole('status')).toContainText(labels.updating);
    } finally {
      gate.resolve();
    }
    await page.clock.resume();
    await expect(page.locator(result)).toBeVisible();
    await expect(input).toBeFocused();
    expect(await page.evaluate(() => history.length)).toBe(length + 1);
    expect(requests).toEqual(['GET:' + locale + ':Tyranno:1']);
  });
  test.describe('touch ' + locale, () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 740 } });
    for (const mode of ['reduce', 'disabled']) {
      test('H1 touch ' + mode, async ({ page, browserName }) => {
        await page.emulateMedia({
          colorScheme: mode === 'reduce' ? 'dark' : 'light',
          reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
        });
        const { input, requests, rect } = await openEarly(page, path, 'Tyranno', {
          touch: true,
          disabledMotion: mode === 'disabled',
        });
        await page.clock.runFor(300);
        await page.clock.resume();
        await expect(page.locator(result)).toBeVisible();
        await expect(input).toHaveAccessibleName(labels.search);
        await expect(input).toBeFocused();
        expect(await input.boundingBox()).toEqual(rect);
        const clear = page.getByRole('button', { name: labels.clear });
        const tabControls = browserName === 'webkit' && process.platform === 'darwin';
        await page.keyboard.press(tabControls ? 'Alt+Tab' : 'Tab');
        await expect(clear).toBeFocused();
        await clear.tap();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue('');
        await expect(page).toHaveURL(path);
        await expect(page.locator(first)).toBeVisible();
        expect(requests).toEqual(['GET:' + locale + ':Tyranno:1']);
      });
    }
  });

  const original = path + '?q=saurus&page=2';
  for (const value of ['', 'Tyranno']) {
    test('H2 replace with "' + value + '" ' + locale, async ({ page }) => {
      const { input, requests, length } = await openEarly(page, original, value);
      await page.clock.runFor(300);
      await page.clock.resume();
      await expect(input).toHaveValue(value);
      await expect(input).toBeFocused();
      await expect(page).toHaveURL(value ? path + '?q=' + value : path);
      await expect(page.locator(value ? result : first)).toBeVisible();
      await expect(page.getByRole('button', { name: labels.clear })).toHaveCount(value ? 1 : 0);
      expect(requests).toEqual(['GET:' + locale + ':' + value + ':1']);
      expect(await page.evaluate(() => history.length)).toBe(length + 1);
      await page.goBack();
      await expect(page).toHaveURL(original);
      await expect(input).toHaveValue('saurus');
      await page.goForward();
      await expect(input).toHaveValue(value);
      expect(requests).toHaveLength(1);
    });
  }

  for (const value of [undefined, ' saurus ', 'e\u0301']) {
    test('H3 equivalent ' + String(value) + ' ' + locale, async ({ page }) => {
      const url = value === 'e\u0301' ? path + '?q=%C3%A9&page=2' : original;
      const { input, requests, length } = await openEarly(page, url, value);
      await page.clock.runFor(650);
      await expect(input).toHaveValue(value ?? 'saurus');
      await expect(page).toHaveURL(url);
      expect(await page.evaluate(() => history.length)).toBe(length);
      expect(requests).toEqual([]);
    });
  }

  for (const enter of [true, false]) {
    test('H4 continue ' + (enter ? 'Enter ' : 'timer ') + locale, async ({ page }) => {
      const { input, requests, length } = await openEarly(page, path, 'Tyr');
      await page.clock.runFor(200);
      await input.pressSequentially('anno');
      await page.clock.runFor(299);
      await expect(page).toHaveURL(path);
      if (enter) await input.press('Enter');
      else await page.clock.runFor(1);
      await expect(page).toHaveURL(path + '?q=Tyranno');
      await page.clock.runFor(400);
      await expect.poll(() => requests).toEqual(['GET:' + locale + ':Tyranno:1']);
      if (!enter) {
        await input.fill('saurus');
        await page.clock.runFor(300);
        await expect(page).toHaveURL(path + '?q=saurus');
      }
      await page.clock.resume();
      expect(await page.evaluate(() => history.length)).toBe(length + 1);
      await page.goBack();
      await expect(input).toHaveValue('');
      await page.goForward();
      await expect(input).toHaveValue(enter ? 'Tyranno' : 'saurus');
    });
  }

  for (const signal of ['compositionstart', 'compositionupdate', 'input', 'silent']) {
    const diagnostic = signal === 'silent';
    test((diagnostic ? 'H5b ' : 'H5a ') + signal + ' ' + locale, async ({ page, browserName }) => {
      const ime =
        diagnostic && browserName === 'chromium'
          ? await page.context().newCDPSession(page)
          : undefined;
      const { input, requests } = await openEarly(page, path, 'Tyr', {
        composing: signal !== 'compositionstart',
        ime,
      });
      if (signal === 'input') {
        await input.evaluate((el) =>
          el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
        );
      } else if (!diagnostic) await input.dispatchEvent(signal);
      await page.clock.runFor(450);
      if (diagnostic) {
        test.info().annotations.push({ type: 'H5b', description: page.url() });
        expect([path, path + '?q=Tyr']).toContain(
          new URL(page.url()).pathname + new URL(page.url()).search
        );
      } else {
        await input.press('Enter');
        await expect(page).toHaveURL(path);
        expect(requests).toEqual([]);
      }
      if (ime) await ime.send('Input.insertText', { text: 'Tyranno' });
      else {
        await input.fill('Tyranno');
        await input.dispatchEvent('compositionend', { data: 'Tyranno' });
      }
      await page.clock.runFor(300);
      await page.clock.resume();
      await expect(page.locator(result)).toBeVisible();
      await expect(page).toHaveURL(path + '?q=Tyranno');
      expect(requests.filter((key) => key.endsWith(':Tyranno:1'))).toHaveLength(1);
      expect(requests.filter((key) => key.endsWith(':Tyr:1')).length).toBeLessThanOrEqual(
        diagnostic ? 1 : 0
      );
    });
  }

  for (const action of ['page', 'back', 'card', 'new tab']) {
    test('H6 interrupt ' + action + ' ' + locale, async ({ page }) => {
      const { input, requests } = await openEarly(page, path, 'Tyranno', {
        previousPage: action === 'back',
      });
      const card = page.locator(first);
      if (action === 'page') await page.getByRole('link', { name: pagination.next }).press('Enter');
      if (action === 'card') await card.press('Enter');
      if (action === 'back') {
        await page.goBack();
        await expect(page).toHaveURL(path + '?page=2');
        await expect(input).toHaveValue('');
      }
      if (action === 'new tab') {
        const popup = page.context().waitForEvent('page');
        await card.click({ modifiers: ['ControlOrMeta'] });
        const other = await popup;
        await expect(other).toHaveURL(path + '/Aardonyx');
        await other.close();
      }
      await page.clock.runFor(500);
      await page.clock.resume();
      if (action === 'new tab') {
        await expect(page.locator(result)).toBeVisible();
        await expect(page).toHaveURL(path + '?q=Tyranno');
        return;
      }
      if (action !== 'back') {
        await expect(page).toHaveURL(path + (action === 'page' ? '?page=2' : '/Aardonyx'));
        await page.goBack();
      }
      await expect(page).toHaveURL(action === 'back' ? path + '?page=2' : path);
      await expect(input).toHaveValue('');
      expect(requests.some((key) => key.includes(':Tyranno:'))).toBe(false);
    });
  }
}
