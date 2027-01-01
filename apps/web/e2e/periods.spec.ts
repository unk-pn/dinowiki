import { expect, ready, test } from './browser';

test('the same specimen survives zoom, interruption and return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '/ru/periods');
  const diagram = page.locator('#b-diagram');
  const canvas = diagram.locator('canvas');
  await expect(canvas).toBeVisible();
  const original = await canvas.evaluate((node) => {
    node.setAttribute('data-original', 'yes');
    return node instanceof HTMLCanvasElement ? node.toDataURL() : '';
  });
  await diagram.locator('[data-unit=Jurassic]').press('Enter');
  await expect(diagram).toHaveAttribute('data-moving', 'in');
  await page.locator('#b-trail button').first().press('Enter');
  await expect(diagram).toHaveAttribute('data-moving', 'out');
  await expect(diagram).not.toHaveAttribute('data-moving', 'out');
  await expect(canvas).toHaveAttribute('data-original', 'yes');
  expect(
    await canvas.evaluate((node) => (node instanceof HTMLCanvasElement ? node.toDataURL() : ''))
  ).toBe(original);
});
test('reduced motion keeps stage selection, history and genus filtering', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/periods');
  const diagram = page.locator('#b-diagram');
  for (const id of ['Cretaceous', 'Late Cretaceous', 'Maastrichtian']) {
    await diagram.locator('[data-unit="' + id + '"]').click();
    await expect(diagram).not.toHaveAttribute('data-moving', /in|out/);
  }
  await page.locator('summary').last().click();
  await page.getByRole('searchbox').fill('тираннозавр');
  await expect(page.locator('.b-row')).toHaveAttribute('href', '/ru/catalog/Tyrannosaurus');
  await page.goBack();
  await expect(page.locator('#b-heading')).toHaveText('Поздний мел');
});

test('language, disclosures and genus links retain geological context', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/periods');
  await expect(page.locator('header [aria-disabled=true]')).toHaveCount(2);
  await page.locator('[data-unit=Cretaceous]').click();
  for (const summary of await page.locator('summary').all()) await summary.click();
  await page.locator('[data-unit="Late Cretaceous"]').click();
  await expect(page.locator('details[open]')).toHaveCount(2);
  await page.locator('[data-unit=Maastrichtian]').click();
  await expect(page.locator('details[open]')).toHaveCount(2);
  await page.getByRole('button', { name: /Русский/ }).click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/periods#layer=Maastrichtian$/);
  await expect(page.locator('#b-heading')).toHaveText('Maastrichtian');
  await page.locator('summary').last().click();
  await page.getByRole('searchbox').fill('Tyrannosaurus');
  await page.locator('.b-row').first().click();
  await page.locator('dd a[href$="layer=Maastrichtian"]').first().click();
  await expect(page.locator('#b-heading')).toHaveText('Maastrichtian');
});

test('interval search spans pages and resets the current page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/periods#layer=Cretaceous');
  await expect(page.locator('#b-heading')).toHaveText('Мел');
  const disclosure = page.locator('details').last();
  await disclosure.locator('summary').press('Enter');
  const rows = disclosure.locator('.b-row');
  await expect(rows).toHaveCount(12);
  const first = await rows.first().innerText();
  await disclosure.getByRole('button', { name: 'Далее' }).click();
  await expect(rows.first()).toBeFocused();
  await expect(rows.first()).not.toHaveText(first);
  await expect(disclosure.getByRole('status')).toContainText('Страница 2');
  const search = disclosure.getByRole('searchbox');
  await search.focus();
  await expect(search).toBeFocused();
  const clipped = await search.evaluate((field) => {
    const rect = field.getBoundingClientRect();
    const style = getComputedStyle(field);
    const extent = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    for (let parent = field.parentElement; parent; parent = parent.parentElement) {
      const bounds = parent.getBoundingClientRect();
      if (
        getComputedStyle(parent).overflowX !== 'visible' &&
        (bounds.left > rect.left - extent || bounds.right < rect.right + extent)
      )
        return true;
      if (parent.tagName === 'DETAILS') break;
    }
    return false;
  });
  expect(clipped).toBe(false);
  await search.fill('тираннозавр');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Tyrannosaurus');
  await disclosure.getByRole('button', { name: 'Очистить поиск' }).click();
  await expect(disclosure.getByRole('searchbox')).toBeFocused();
  await expect(disclosure.getByRole('searchbox')).toHaveValue('');
  await expect(disclosure.getByRole('status')).toContainText('Страница 1 ');
  await expect(disclosure.getByRole('button', { name: 'Назад' })).toBeDisabled();
  await disclosure.locator('summary').press('Space');
  await expect(disclosure).not.toHaveAttribute('open', '');
});

test('genus navigation zooms once and opening the long list keeps its summary in view', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '/ru/catalog/Achelousaurus');
  await page.locator('dd a[href$="layer=Campanian"]').first().click();
  const diagram = page.locator('#b-diagram');
  await expect(diagram).toHaveAttribute('data-moving', 'in');
  // The marker alone can disappear before the first painted frame.
  const positions = await diagram.evaluate(async (box) => {
    const samples = new Set<string>();
    while (box.hasAttribute('data-moving')) {
      await new Promise(requestAnimationFrame);
      const visible = box.querySelectorAll<HTMLElement>('.b-layer:not([hidden])');
      if (visible.length) samples.add(Array.from(visible, (node) => node.style.top).join(','));
    }
    return samples.size;
  });
  expect(positions).toBeGreaterThan(2);
  await expect(diagram).not.toHaveAttribute('data-moving', 'in');
  await expect(page).toHaveURL(/\/ru\/periods#layer=Campanian$/);
  const details = page.locator('details').last();
  const summary = details.locator('summary');
  await summary.click();
  await expect(details).toHaveAttribute('data-closing', 'false');
  await expect(details).not.toHaveAttribute('data-closing', 'false');
  await expect(summary).toBeInViewport({ ratio: 1 });
  await expect(details.getByRole('searchbox')).toBeInViewport({ ratio: 1 });
  await summary.click();
  await expect(details).toHaveAttribute('data-closing', 'true');
  await expect(details).not.toHaveAttribute('open', '');
});
