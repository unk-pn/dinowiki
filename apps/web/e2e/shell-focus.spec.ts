import { expect, ready, test } from './browser';

const mobile = { width: 1023, height: 550 };
const desktop = { width: 1024, height: 550 };

test.use({ hasTouch: true });

for (const mode of ['normal', 'reduce', 'disabled']) {
  for (const input of ['Enter', 'touch']) {
    for (const scenario of ['R1', 'R2', 'R3']) {
      test(`${scenario} restores Shell focus with ${mode} motion and ${input} opening`, async ({
        page,
        browserName,
      }) => {
        if (mode === 'reduce') await page.emulateMedia({ reducedMotion: 'reduce' });
        if (mode === 'disabled') {
          await page.addInitScript(() =>
            Object.defineProperty(document, 'startViewTransition', { value: undefined })
          );
        }
        await ready(page);
        await page.setViewportSize(mobile);
        if (mode === 'disabled') {
          await page.addStyleTag({
            content:
              '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}',
          });
        }

        const menu = page.getByRole('button', { name: 'Open menu' });
        const drawer = page.locator('[role="dialog"]');
        const banner = page.getByRole('banner');
        if (input === 'touch') await menu.tap();
        else await menu.press('Enter');
        await expect(drawer.locator(':focus')).toHaveCount(1);

        await page.keyboard.press('Escape');
        await page.setViewportSize(desktop);
        if (scenario === 'R1') await expect(drawer).toHaveCount(0);
        if (scenario !== 'R3') await page.setViewportSize(mobile);

        const destination =
          scenario === 'R3' ? banner.getByRole('link', { name: 'DinoWiki' }) : menu;
        await expect(drawer).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
        await expect(destination).toBeVisible();
        await expect(destination.and(page.locator(':focus-visible'))).toBeFocused();
        await page.keyboard.press(
          browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
        );
        await expect(
          banner.getByRole('link', { name: scenario === 'R3' ? 'Home' : 'DinoWiki', exact: true })
        ).toBeFocused();

        await page.mouse.move(900, 420);
        await page.mouse.wheel(0, 360);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
      });
    }
  }
}

test('preserves page focus across the breakpoint and prioritizes navigation to main', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  await page.setViewportSize(mobile);
  const menu = page.getByRole('button', { name: 'Open menu' });
  const drawer = page.getByRole('dialog');
  const search = page.getByRole('textbox');
  await menu.press('Enter');
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await search.focus();
  await page.setViewportSize(desktop);
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
  await expect(search).toBeFocused();
  await page.setViewportSize(mobile);
  await expect(menu).toBeVisible();
  await expect(search).toBeFocused();

  await menu.press('Enter');
  await drawer.getByRole('link', { name: 'Home', exact: true }).press('Enter');
  await page.setViewportSize(desktop);
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole('main')).toBeFocused();
});

test('preserves content focused before the Drawer autofocus callback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await ready(page);
  await page.setViewportSize(mobile);
  const menu = page.getByRole('button', { name: 'Open menu' });
  const drawer = page.getByRole('dialog');
  const search = page.getByRole('textbox');
  await menu.press('Enter');
  await expect(drawer.locator(':focus')).toHaveCount(1);

  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 100);
  await page.keyboard.press('Escape');
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await search.focus();
  await expect(search).toBeFocused();
  await page.clock.runFor(100);
  await expect(search).toBeFocused();
});

test('ignores a previous Drawer autofocus after reopening', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await ready(page);
  await page.setViewportSize(mobile);
  const menu = page.getByRole('button', { name: 'Open menu' });
  const drawer = page.locator('[role="dialog"]');
  await menu.press('Enter');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await drawer.evaluate((element) => {
    element.addEventListener('focusScope.autoFocusOnUnmount', () => {
      document.body.dataset.previousDrawerClosed = 'true';
    });
  });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 100);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveAttribute('data-previous-drawer-closed');
  await menu.press('Enter');
  await expect(drawer.locator(':focus')).toHaveCount(1);

  const backgroundMenu = page.locator('header button[aria-label="Open menu"]');
  await backgroundMenu.evaluate((button) => {
    if (!(button instanceof HTMLElement)) throw new Error('Missing HTML trigger');
    const focus = button.focus.bind(button);
    button.focus = (options) => {
      button.dataset.lateFocus = 'true';
      focus(options);
    };
  });
  await page.clock.runFor(100);
  await expect(page.locator('body')).toHaveAttribute('data-previous-drawer-closed', 'true');
  await expect(backgroundMenu).not.toHaveAttribute('data-late-focus');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.clock.resume();
  await expect(menu).toBeFocused();
});

test('restores focus after closing Russian menus on a narrow touch viewport', async ({ page }) => {
  await ready(page, '/ru/catalog');
  await page.setViewportSize({ width: 320, height: 550 });
  const menu = page.getByRole('button', { name: 'Открыть меню' });
  const drawer = page.getByRole('dialog');
  await menu.tap();
  const language = drawer.getByRole('button', { name: 'Русский — Язык' });
  await language.tap();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(language).toBeFocused();
  await drawer.getByRole('button', { name: 'Закрыть меню' }).tap();
  await expect(menu).toBeFocused();
});
