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
  await page.locator('.b-filter').fill('тираннозавр');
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
  await page.locator('.b-filter').fill('Tyrannosaurus');
  await page.locator('.b-row').first().click();
  await page.locator('dd a[href$="#layer=Maastrichtian"]').first().click();
  await expect(page.locator('#b-heading')).toHaveText('Maastrichtian');
});
