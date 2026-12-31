import AxeBuilder from '@axe-core/playwright';

import { expect, ready, test } from './browser';

test('opens a genus and restores the catalog card focus', async ({ page }) => {
  await ready(page, '/en/catalog?q=Spinosaurus');
  const card = page.locator('[data-catalog-genus=Spinosaurus]');
  await card.click();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Overview');
  await page.goBack();
  await expect(card).toBeFocused();
});
test('keeps the branch and selected stage across navigation', async ({ page }) => {
  await ready(page, '/ru/catalog/Spinosaurus');
  const panel = page.getByRole('tabpanel');
  await panel.getByRole('button', { name: /альбский/i }).click();
  await expect(panel.getByText(/Только общая граница/)).toHaveCount(2);
  await panel.getByRole('button', { name: /Aptian|аптский/i }).click();
  await expect(panel.getByRole('link', { name: /Irritator/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Эволюция и родство' }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(6);
  for (const count of [6, 3, 5])
    await panel.getByRole('button', { name: new RegExp('\\+' + count + '$') }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(20);
  await expect(panel.getByRole('list').locator('svg path')).toHaveCount(19);
  await panel.getByRole('link', { name: 'Irritator' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Irritator');
  await page.goBack();
  await expect(panel.getByRole('listitem')).toHaveCount(20);
  await page.getByRole('tab', { name: 'Геологическое время' }).click();
  await expect(panel.getByRole('button', { pressed: true })).toContainText(/Aptian|^Апт$/i);
});
test('keeps the species image separate and returns keyboard focus', async ({ page }) => {
  await ready(page, '/ru/catalog/Irritator');
  await expect(page.getByText('Иллюстрация пока отсутствует')).toBeVisible();
  await page.getByRole('tab', { name: 'Виды' }).click();
  const trigger = page.getByRole('tabpanel').getByRole('button', { name: /Irritator challengeri/ });
  await trigger.click();
  await expect(page.getByRole('dialog')).toContainText('PaleoGeekSquared');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
test('supports keyboard tabs, short panels and narrow reduced motion layouts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await ready(page, '/en/catalog/Spinosaurus');
  const first = page.getByRole('tab', { name: 'Overview' });
  await first.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  const panel = page.getByRole('tabpanel');
  const more = panel.getByRole('button', { name: /Show .* more/ });
  await more.click();
  await expect(panel.locator('li[inert]')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Collapse' }).click();
  await expect(panel.locator('li:not([inert])')).toHaveCount(3);
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    for (const tab of await page.getByRole('tab').all()) {
      await tab.click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        )
      ).toBeLessThanOrEqual(0);
    }
  }
  const result = await new AxeBuilder({ page })
    .include('article')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
});

test('displays incomplete dates without a bar and preserves multiple Jurassic intervals', async ({
  page,
}) => {
  await ready(page, '/ru/catalog/Anhuilong');
  await page.getByRole('tab', { name: 'Геологическое время' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('средняя юра');
  await expect(page.getByRole('tabpanel').getByRole('button')).toHaveCount(0);
  await ready(page, '/ru/catalog/Camarasaurus');
  await page.getByRole('tab', { name: 'Геологическое время' }).click();
  await expect(page.locator('[data-species]').nth(1)).toBeVisible();
});
test('links species to their own find and interval and handles fast tab changes', async ({
  page,
}) => {
  await ready(page, '/en/catalog/Spinosaurus');
  const panel = page.getByRole('tabpanel');
  await page.getByRole('tab', { name: 'Species' }).click();
  const mirabilis = panel.locator('[data-species="Spinosaurus mirabilis"]');
  await expect(mirabilis).toContainText('Sereno et al., 2026');
  await expect(mirabilis.getByText('No estimate')).toHaveCount(2);
  await mirabilis.getByRole('link', { name: /Niger/ }).click();
  await expect(mirabilis).toBeFocused();
  await panel.getByRole('link', { name: /Geological time/ }).click();
  await expect(mirabilis).toBeFocused();
  await page.getByRole('tab').evaluateAll((tabs) => {
    for (const tab of tabs) if (tab instanceof HTMLButtonElement) tab.click();
  });
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Sources');
});

test('navigates real clades and pages direct children', async ({ page }) => {
  await ready(page, '/en/catalog/Spinosaurus?tab=taxonomy');
  const panel = page.getByRole('tabpanel');
  await panel.getByRole('button', { name: 'Dinosauria ›' }).click();
  await panel.getByRole('button', { name: 'Ornithischia', exact: true }).click();
  await panel.getByRole('button', { name: /Up one level/ }).click();
  await expect(panel.getByRole('button', { name: 'Dinosauria', exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'Theropoda ›', exact: true }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(9);
  await panel.getByRole('button', { name: /More branches/ }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(17);
  await panel.getByRole('button', { name: 'Return to genus' }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(6);
});

test('fits long headings and preserves whole names on side branches', async ({ page }) => {
  for (const genus of ['Aardonyx', 'Adeopapposaurus', 'Micropachycephalosaurus', 'Velociraptor']) {
    await page.setViewportSize({ width: 1319, height: 820 });
    await ready(page, '/ru/catalog/' + genus + '?tab=taxonomy');
    const panel = page.getByRole('tabpanel');
    await expect(panel.getByRole('listitem').first()).toBeVisible();
    await expect(panel).not.toContainText(/unranked/i);
    if (genus === 'Aardonyx')
      await expect(panel.getByRole('link', { name: /Antetonitrus/ })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1319, 768, 320]) {
      await page.setViewportSize({ width, height: 820 });
      const title = page.locator('article h1');
      const scenario = genus + ' at ' + width + 'px';
      await expect
        .poll(() => title.evaluate((h) => h.scrollWidth - h.clientWidth), {
          message: scenario + ' heading overflow in pixels',
        })
        .toBeLessThanOrEqual(0);
      await expect
        .poll(
          () => title.evaluate((h) => h.clientHeight / parseFloat(getComputedStyle(h).lineHeight)),
          { message: scenario + ' heading height in lines' }
        )
        .toBeLessThan(1.5);
      const names = panel.locator('li i');
      expect(await names.count()).toBeGreaterThan(0);
      expect(
        await names.evaluateAll((items) =>
          items.every(
            (name) =>
              name.getClientRects().length === 1 && name.getBoundingClientRect().right <= innerWidth
          )
        )
      ).toBe(true);
    }
  }
});

test('keeps a multi-stage overview compact and its narrow stages selectable', async ({ page }) => {
  await ready(page, '/ru/catalog/Adeopapposaurus');
  const panel = page.getByRole('tabpanel');
  const heading = panel.getByRole('heading', { name: /ранняя юра/i });
  await expect(heading).toBeVisible();
  for (const width of [1319, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await expect
      .poll(() =>
        heading.evaluate(
          (el) =>
            el.clientHeight < parseFloat(getComputedStyle(el).lineHeight) * 1.5 &&
            el.parentElement?.scrollWidth === el.parentElement?.clientWidth
        )
      )
      .toBe(true);
  }
  await panel.getByRole('button', { name: /геттангский/i }).click();
  await expect(panel.getByRole('button', { pressed: true })).toHaveAccessibleName(/геттангский/i);
});

test('animates the shared illustration back to a scrolled catalog card', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '/en/catalog');
  const card = page.locator('[data-catalog-genus=Adasaurus]');
  await card.scrollIntoViewIfNeeded();
  await card.locator('img').evaluate(async (image) => {
    if (image instanceof HTMLImageElement) await image.decode();
  });
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(0);
  await page.evaluate(() => {
    document.addEventListener('animationend', (event) => {
      if (event.pseudoElement.startsWith('::view-transition-group(work-adasaurus-')) {
        document.documentElement.dataset.lastFlight = location.pathname;
      }
    });
  });
  const root = page.locator('html');
  await card.click();
  await expect(root).toHaveAttribute('data-last-flight', '/en/catalog/Adasaurus');
  await page.goBack();
  await expect(root).toHaveAttribute('data-last-flight', '/en/catalog');
  await expect(card).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBeCloseTo(before, 0);
  await expect(card.locator('img')).toBeVisible();
});

test('keeps wide and tall artwork contained in the same frame on both routes', async ({ page }) => {
  for (const genus of ['Aardonyx', 'Brachiosaurus', 'Spinosaurus']) {
    await ready(page, '/en/catalog?q=' + genus);
    const card = page.locator('[data-catalog-genus="' + genus + '"]');
    const thumbnail = card.locator('[data-illustration]');
    for (const frame of [thumbnail, page.locator('article header [data-illustration]')]) {
      await expect(frame).toBeVisible();
      const bounds = await frame.boundingBox();
      if (!bounds) throw new Error('Missing frame for ' + genus);
      expect(bounds.width / bounds.height).toBeCloseTo(16 / 9, 2);
      await expect(frame.locator('img')).toHaveCSS('object-fit', 'contain');
      if (frame === thumbnail) await card.click();
    }
  }
});

test('image credits keep public domain text and separate linked licences', async ({ page }) => {
  await ready(page, '/en/catalog/Aardonyx');
  const caption = page.locator('main figure figcaption').first();
  await expect(caption).toContainText('Public Domain');
  await expect(caption.getByRole('link')).toHaveCount(1);
  await expect(caption.getByRole('link')).toHaveAttribute(
    'href',
    /^https:\/\/commons\.wikimedia\.org/
  );
  await ready(page, '/en/catalog/Tyrannosaurus');
  await expect(caption.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/'
  );
});
