import { expect, ready, test } from './browser';
test.use({ hasTouch: true });
for (const mode of ['normal', 'reduce', 'disabled']) {
  test('retains focus, theme and controls with motion ' + mode, async ({ page }) => {
    if (mode === 'reduce') await page.emulateMedia({ reducedMotion: 'reduce' });
    if (mode === 'disabled')
      await page.addInitScript(() =>
        Object.defineProperty(document, 'startViewTransition', {
          value: undefined,
        })
      );
    await ready(page);
    if (mode === 'disabled')
      await page.addStyleTag({
        content:
          '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}',
      });
    const root = page.locator('html');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(root).toHaveClass(/dark/);
    const toggle = page.getByRole('button', { name: /Switch to/ });
    await toggle.click();
    if (mode === 'normal') {
      await expect(root).toHaveAttribute('data-reveal', '');
      await toggle.press('Enter');
      await expect(root).not.toHaveAttribute('data-reveal');
      await expect(root).toHaveClass(/dark/);
      await toggle.click();
    }
    await expect(root).toHaveClass(/light/);
    await expect(root).not.toHaveAttribute('data-reveal');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(root).toHaveClass(/light/);
    await page.getByRole('link', { name: 'Next' }).click();
    await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
    if (mode !== 'normal') await expect(root).toHaveCSS('scroll-behavior', 'auto');
    const menu = page.getByRole('button', { name: 'Open menu' });
    const dialog = page.getByRole('dialog');
    await page.setViewportSize({ width: 1023, height: 800 });
    await menu.tap();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await menu.tap();
    await expect(dialog).toBeAttached();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'DinoWiki' })).toBeFocused();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
    await page.setViewportSize({ width: 1023, height: 800 });
    await menu.press('Enter');
    await expect(dialog).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(page.locator('[role=dialog][data-state=open]')).toHaveCount(0);
    await page.setViewportSize({ width: 1023, height: 800 });
    await expect(menu).toBeFocused();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(menu).toBeFocused();
    await menu.tap();
    const language = dialog.getByRole('button', {
      name: 'English — Language',
    });
    await language.tap();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(language).toBeFocused();
    await dialog.getByRole('link', { name: 'Home', exact: true }).tap();
    await expect(page.getByRole('main')).toBeFocused();
    await expect(page).toHaveURL(/\/en$/);
    await page.goto('/en/catalog/Tyrannosaurus');
    if (mode === 'disabled')
      await page.addStyleTag({
        content: '*{animation:none!important;transition:none!important}',
      });
    await expect(root).toHaveClass(/light/);
    const trigger = page.getByRole('button', { name: /Enlarge/ });
    await trigger.tap();
    await expect(dialog.getByRole('button', { name: 'Close illustration' })).toBeInViewport();
    await expect(dialog.getByText(/Steveoc 86/)).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();
    await expect(dialog.getByRole('img')).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}
test('interrupts a live reveal by pointer and releases it after navigation', async ({ page }) => {
  await ready(page);
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: /Switch to/ });
  const box = await toggle.boundingBox();
  if (!box) throw new Error('Missing theme button');
  await toggle.click();
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .some(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === 'theme-reveal' &&
          animation.playState === 'running'
      )
  );
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(root).not.toHaveAttribute('data-reveal');
  await expect(root).toHaveClass(/light/);
  await toggle.click();
  await expect(root).toHaveAttribute('data-reveal', '');
  await page.getByRole('link', { name: 'Home', exact: true }).evaluate((link) => {
    if (link instanceof HTMLElement) link.click();
  });
  await expect(page).toHaveURL(/\/en$/);
  await expect(root).not.toHaveAttribute('data-reveal');
  await expect(root).toHaveClass(/dark/);
  await expect(toggle).toBeEnabled();
});
