import AxeBuilder from '@axe-core/playwright';

import { expect, ready, test } from './browser';

test.describe('credits before hydration', () => {
  test.use({ javaScriptEnabled: false });
  test('aligns the marker with the scientific data tab on first paint', async ({ page }) => {
    await page.goto('/ru/credits');
    const first = page.getByRole('tab').first();
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveAccessibleName('Научные данные');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const tab = await first.boundingBox();
    const marker = await page.locator('[data-marker]').boundingBox();
    if (!tab || !marker) throw new Error('Missing credits navigation');
    expect(Math.abs(marker.y - tab.y)).toBeLessThan(1);
  });
});

test('keeps the desk steady and retargets the moving sheets without a reset', async ({ page }) => {
  await ready(page, '/en/credits');
  const tabs = page.getByRole('tab');
  const panel = page.getByRole('tabpanel');
  await expect(panel).toHaveAccessibleName('Scientific data');
  await page.getByRole('tab', { name: 'Technology' }).click();
  await expect(panel).toHaveAccessibleName('Technology');
  const footer = page.getByRole('contentinfo');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const top = await footer.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const paper = page.locator('[data-paper="0"]');
  const hit = page.locator('[data-leaf="0"]');
  await hit.hover();
  await expect(paper).toHaveAttribute('data-preview', '');
  await expect(paper).toHaveAttribute('transform', /translate\(-3\.100 -2\.300\)/);
  await page.mouse.move(0, 0);
  await expect(paper).not.toHaveAttribute('data-preview', '');
  await hit.dispatchEvent('pointerdown', { button: 0, pointerType: 'touch' });
  await hit.dispatchEvent('pointercancel', { pointerType: 'touch' });
  await hit.click();
  await page.mouse.move(0, 0);
  await expect(tabs.first()).toBeFocused();
  await expect(panel).toHaveAccessibleName('Scientific data');
  await expect(panel.getByRole('link', { name: /2026.12.19.2/ })).toHaveAttribute(
    'href',
    'https://github.com/open-paleo/data/tree/2026.12.19.2'
  );
  await expect(paper).toHaveAttribute('transform', /translate\(-9\.400 -3\.300\)/);
  const motion = await tabs.evaluateAll(async (buttons) => {
    const sheet = document.querySelector('[data-paper="0"]');
    const initial = sheet?.getAttribute('transform');
    const images = buttons[1],
      community = buttons[3];
    if (!(images instanceof HTMLButtonElement) || !(community instanceof HTMLButtonElement))
      throw new Error('Missing tabs');
    images.click();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const before = sheet?.getAttribute('transform');
    community.click();
    return { initial, before, after: sheet?.getAttribute('transform') };
  });
  expect(motion.before).not.toBe(motion.initial);
  expect(motion.after).toBe(motion.before);
  await expect(panel).toHaveAccessibleName('Community');
  await expect(panel.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/unk-pn/dinowiki/issues'
  );
  await expect(page.locator('[data-paper="3"]')).toHaveAttribute(
    'transform',
    /translate\(-9\.400 -3\.300\)/
  );
  await tabs.nth(1).click();
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Image contributors');
  expect(await footer.evaluate((el) => el.getBoundingClientRect().top + scrollY)).toBe(top);
});

test('supports tab keys, history, locale changes and reduced motion', async ({ page }) => {
  await ready(page, '/en/credits#images');
  const tab = page.getByRole('tab', { selected: true });
  await expect(tab).toHaveText('Images');
  await tab.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowDown');
  await expect(tab).toHaveText('Scientific data');
  await expect(tab).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-picked]')).toHaveAttribute(
    'transform',
    /translate\(-9\.400 -3\.300\)/
  );
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tabpanel')).toBeFocused();
  await page.goBack();
  await expect(tab).toHaveText('Scientific data');
  await page.goForward();
  await expect(tab).toHaveText('Images');
  await page.getByRole('button', { name: /Language/ }).click();
  await page.getByRole('menuitem', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/ru\/credits#images$/);
  await expect(tab).toHaveText('Изображения');
  await page.getByRole('button', { name: /Включить/ }).click();
  await expect(tab).toHaveText('Изображения');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Благодарности и лицензии' })
    .click();
  await expect(page).toHaveURL(/ru\/credits#images$/);
  await page.getByRole('link', { name: 'Перейти к содержимому' }).press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(tab).toHaveText('Изображения');
});

test('copies the citation and offers selected text when clipboard access fails', async ({
  page,
}) => {
  await ready(page, '/en/credits#data');
  const copy = page.getByRole('button', { name: 'Copy citation' });
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          document.body.dataset.citation = text;
        },
      },
      configurable: true,
    })
  );
  await copy.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toBeVisible();
  const citation = await page.locator('body').getAttribute('data-citation');
  expect(citation).toContain('Open Paleo contributors');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await copy.click();
  const field = page.getByRole('dialog').getByRole('textbox');
  await expect(field).toBeFocused();
  expect(
    await field.evaluate(
      (el) =>
        el instanceof HTMLTextAreaElement && el.value.slice(el.selectionStart, el.selectionEnd)
    )
  ).toBe(citation);
  await page.keyboard.press('Escape');
  await expect(copy).toBeFocused();
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () =>
          new Promise((_, reject) =>
            window.addEventListener('deny', () => reject(new Error('Denied')), { once: true })
          ),
      },
    })
  );
  await copy.click();
  await page.getByRole('tab', { name: 'Images' }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('deny')));
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('hydrates the server copyright year even when the browser clock differs', async ({ page }) => {
  const year = new Date().getUTCFullYear();
  await page.clock.setFixedTime(new Date(Date.UTC(year + 1, 0, 2)));
  await ready(page, '/en/credits');
  await expect(page.getByRole('contentinfo')).toContainText('© ' + year + ' DinoWiki');
});

test.describe('touch', () => {
  test.use({ hasTouch: true });
  test('keeps mobile controls accessible with effects disabled', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto('/ru/credits');
    await expect(page.locator('[data-marker]')).toHaveAttribute('style', /translateY/);
    await page.addStyleTag({
      content: '* { transition:none!important; animation:none!important }',
    });
    for (const index of [0, 1, 2, 3]) {
      await page.locator('[data-leaf="' + index + '"]').tap();
      await expect(page.getByRole('tab').nth(index)).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('tabpanel')).toHaveCount(1);
      expect(await page.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true
      );
    }
    const scan = await new AxeBuilder({ page })
      .include('main')
      .include('footer')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(scan.violations).toEqual([]);
  });

  for (const locale of ['ru', 'en']) {
    test('renders one accessible footer across public routes in ' + locale, async ({ page }) => {
      const mobile = locale === 'ru';
      await page.setViewportSize({ width: mobile ? 390 : 1440, height: 800 });
      const theme = mobile ? 'dark' : 'light';
      await page.emulateMedia({ colorScheme: theme });
      for (const path of [
        '',
        '/catalog',
        '/catalog/Tyrannosaurus',
        '/evolution',
        '/periods',
        '/credits',
      ]) {
        await page.goto('/' + locale + path);
        const footer = page.getByRole('contentinfo');
        await expect(footer).toHaveCount(1);
        await expect(footer).toContainText('© ' + new Date().getUTCFullYear() + ' DinoWiki');
        await expect(footer.locator('img')).toHaveCount(0);
        await expect(footer.getByText('DinoWiki', { exact: true })).toHaveCount(0);
        await expect(page.getByRole('banner').locator('img:visible')).toHaveAttribute(
          'src',
          '/brand/logo-' + theme + '.svg'
        );
        await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
          'href',
          'https://github.com/unk-pn/dinowiki'
        );
        const credits = footer.getByRole('link', {
          name: mobile ? 'Благодарности и лицензии' : 'Credits & Licenses',
        });
        await expect(credits).toHaveAttribute('href', '/' + locale + '/credits');
        await credits.scrollIntoViewIfNeeded();
        await expect(credits).toBeInViewport();
        expect(
          await footer.evaluate(
            (el) =>
              el.getBoundingClientRect().top >=
              (document.querySelector('main')?.getBoundingClientRect().bottom ?? Infinity) - 1
          )
        ).toBe(true);
        if (path === '/credits') await expect(credits).toHaveAttribute('aria-current', 'page');
        else {
          if (mobile) await credits.tap();
          else await credits.press('Enter');
          await expect(page.getByRole('tablist')).toBeVisible();
        }
      }
    });
  }
});

test('restores a deep link after navigating away mid-flight', async ({ page }) => {
  await ready(page, '/en/credits#unknown');
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Scientific data');
  await page.getByRole('tab', { name: 'Community' }).press('Enter');
  await page.getByRole('banner').getByRole('link', { name: 'DinoWiki' }).press('Enter');
  await expect(page).toHaveURL(/\/en$/);
  await page.goBack();
  await expect(page).toHaveURL(/credits#community$/);
  await expect(page.getByRole('tabpanel')).toHaveAccessibleName('Community');
  await expect(page.locator('[data-picked]')).toHaveAttribute(
    'transform',
    /translate\(-9\.400 -3\.300\)/
  );
});
