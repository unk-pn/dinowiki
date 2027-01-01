import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, ready, test } from './browser';

function vertex(page: Page, key: string) {
  return page.locator('div[data-key="' + key + '"]');
}
async function find(page: Page, key: string) {
  const input = page.getByRole('combobox');
  await input.fill(key);
  await expect(page.getByRole('option').first()).toContainText(key);
  await input.press('Enter');
  await expect(vertex(page, key).locator('[aria-pressed=true]')).toBeInViewport();
  await expect(page.locator('#taxon [aria-current=location]')).toHaveText(key);
}

test('repeated clade selection hides only its direct genera', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/evolution');
  const group = vertex(page, 'Saurischia');
  const name = group.locator('[aria-pressed]');
  const genera = page.locator('button[data-kind=genus]');
  await name.click();
  await expect(genera).toHaveCount(5);
  await name.click();
  await expect(genera).toHaveCount(0);
  await expect(group.getByRole('button', { name: 'Ещё 5 родов' })).toBeAttached();
  await expect(name).toHaveAttribute('aria-pressed', 'true');
  await expect(vertex(page, 'Theropoda')).toBeAttached();
  await expect(page.locator('#taxon [aria-current=location]')).toHaveText('Saurischia');
  await name.press('Enter');
  await expect(genera).toHaveCount(5);
  await name.press('Enter');
  await expect(genera).toHaveCount(0);
});

test('explores all immediate children and selects only explicit names', async ({ page }) => {
  await ready(page, '/ru/evolution');
  await expect(page.locator('div[data-key]')).toHaveCount(8);
  await expect(page.locator('#taxon')).toHaveCount(0);
  await expect(page.locator('path[data-active=true]')).toHaveCount(0);
  const group = vertex(page, 'Ornithischia');
  await expect(page.locator('button[data-kind=genus]')).toHaveCount(0);
  await group.locator('[aria-pressed]').click();
  await expect(page.locator('button[data-kind=genus]')).toHaveCount(14);
  await group.getByRole('button', { name: 'Скрыть роды' }).click();
  await expect(group.locator('[aria-pressed=true]')).toHaveCount(1);
  await expect(page.locator('#selected-name')).toHaveText('Птицетазовые динозавры');
  await expect(page.locator('#taxon header i')).toHaveText('Ornithischia');
  await expect(page.locator('#taxon nav button')).toHaveText(['Dinosauria', 'Ornithischia']);
  await expect(vertex(page, 'Genasauria')).toHaveCount(1);
  await expect(page.locator('button[data-kind=genus]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Ещё 5 родов/ })).toHaveCount(2);
  await group.getByRole('button', { name: /Ещё 14 родов/ }).click();
  await expect(page.locator('button[data-kind=genus]')).toHaveCount(14);
  await expect(group.locator('[aria-pressed=true]')).toHaveCount(1);
  await group.getByRole('button', { name: 'Свернуть Ornithischia' }).click();
  await expect(page.locator('div[data-key]')).toHaveCount(6);
  await expect(group.locator('[aria-pressed=true]')).toHaveCount(1);
  await group.locator('[aria-pressed]').click();
  await expect(page.locator('div[data-key]')).toHaveCount(22);
  await vertex(page, 'Dinosauria').getByRole('button', { name: 'Свернуть Dinosauria' }).click();
  await expect(group).toHaveCount(0);
  await expect(page.locator('#selected-name')).toHaveText('Птицетазовые динозавры');
  await page.getByRole('button', { name: 'К выбору' }).click();
  await expect(group.locator('[aria-pressed=true]')).toBeInViewport();
  await page.getByRole('button', { name: 'Снять выделение' }).click();
  await expect(page.locator('#taxon')).toHaveCount(0);
  for (const key of [
    'Theropoda',
    'Spinosauridae',
    'Spinosaurinae',
    'Spinosaurus',
    'Tyrannosaurus',
  ]) {
    await find(page, key);
    if (key !== 'Spinosaurus' && key !== 'Tyrannosaurus')
      await expect(vertex(page, key).locator('[aria-expanded]')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
  }
  await page.getByRole('button', { name: 'К обзору дерева' }).click();
  await expect(page.locator('div[data-key]')).toHaveCount(8);
  await expect(page.locator('#taxon')).toHaveCount(0);
});

test('restores camera, branches and selection across history in both directions', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/catalog/Spinosaurus?tab=taxonomy');
  await page.getByRole('link', { name: 'Открыть в дереве эволюции' }).click();
  await expect(vertex(page, 'Spinosaurus').locator('[aria-pressed=true]')).toBeInViewport();
  await find(page, 'Tyrannosaurus');
  await page.getByRole('button', { name: 'Увеличить' }).click();
  const region = page.getByRole('region', { name: 'Интерактивное дерево Dinosauria' });
  await region.press('ArrowDown');
  const snapshot = () =>
    region.evaluate((el) => ({
      transform: el.querySelector('div')?.style.transform,
      opened: Array.from(el.querySelectorAll('[aria-expanded=true]'), (e) =>
        e.getAttribute('aria-label')
      ),
      selection: el.querySelector('[aria-pressed=true]')?.textContent,
    }));
  const saved = await snapshot();
  expect(saved.transform).toContain('scale(1.25)');
  const title = page.locator('#selected-name a');
  await expect(title).toHaveText('Тираннозавр');
  await expect(page.locator('#taxon nav li span').first()).toHaveText('›');
  await expect(title).toHaveCSS('text-decoration-line', 'underline');
  const color = await title.evaluate((el) => getComputedStyle(el).color);
  await title.hover();
  await expect(title).not.toHaveCSS('color', color);
  await expect(title).toHaveCSS('text-decoration-line', 'underline');
  await title.click();
  await expect(page).toHaveURL(/catalog\/Tyrannosaurus$/);
  await page.goBack();
  await expect.poll(snapshot).toEqual(saved);
  await page.goBack();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Эволюция и родство');
  await page.goForward();
  await expect.poll(snapshot).toEqual(saved);
  await page.goForward();
  await expect(page).toHaveURL(/catalog\/Tyrannosaurus$/);
});

test('fits a wide branch and locates the selection on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/en/evolution');
  await expect(vertex(page, 'Dinosauria')).toBeAttached();
  await find(page, 'Somphospondyli');
  const group = vertex(page, 'Somphospondyli');
  const count = await page.locator('div[data-key]').count();
  await group.locator('[aria-expanded]').click();
  await expect(page.locator('div[data-key]')).toHaveCount(count + 39);
  await page.getByRole('button', { name: 'Fit', exact: true }).click();
  const resultGeometry = await geometry(page);
  expect(resultGeometry).toEqual({ clipped: false, overlaps: false, crossings: [] });
  await page.getByRole('button', { name: 'Locate', exact: true }).click();
  await expect(group.locator('[aria-pressed]')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const result = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});

test('retries missing pages and discards a late branch after reset', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let calls = 0;
  page.on('request', (req) => {
    if (req.url().includes('/children?')) calls++;
  });
  await ready(page, '/en/evolution');
  await expect(vertex(page, 'Dinosauria')).toBeAttached();
  expect(calls).toBe(0);
  await find(page, 'Nodosauridae');
  const before = await page.locator('div[data-key]').count();
  const pattern = '**/clades/Nodosauridae/children?offset=8&*';
  await page.route(pattern, (route) =>
    route.fulfill({ status: 404, json: { error: { code: 'not_found', message: 'Missing' } } })
  );
  await vertex(page, 'Nodosauridae').locator('[aria-expanded]').click();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.locator('div[data-key]')).toHaveCount(before);
  await page.unroute(pattern);
  calls = 0;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('div[data-key]')).toHaveCount(before + 36);
  expect(calls).toBe(1);
  await find(page, 'Somphospondyli');
  const gate = Promise.withResolvers<void>();
  await page.route('**/clades/Somphospondyli/children?offset=0&*', async (route) => {
    await gate.promise;
    await route.continue();
  });
  const started = page.waitForRequest('**/clades/Somphospondyli/children?offset=0&*');
  await vertex(page, 'Somphospondyli').locator('[aria-expanded]').click();
  await started;
  await page.getByRole('button', { name: 'Tree overview' }).click();
  await expect(page.locator('#taxon')).toHaveCount(0);
  const finished = page.waitForResponse('**/clades/Somphospondyli/children?offset=32&*');
  gate.resolve();
  await finished;
  await expect(page.locator('div[data-key]')).toHaveCount(8);
  await expect(page.locator('#taxon')).toHaveCount(0);
});

for (const platform of ['MacIntel', 'Win32', 'Linux x86_64']) {
  test('pans and zooms independently on ' + platform, async ({ page }) => {
    await page.addInitScript(
      (value) => Object.defineProperty(navigator, 'platform', { value }),
      platform
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page, '/en/evolution');
    const sheet = page
      .getByRole('region', { name: 'Interactive Dinosauria tree' })
      .locator(':scope > div');
    const transform = () =>
      sheet.evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return { x: m.e, y: m.f, z: m.a };
      });
    const initial = await transform();
    const wheel = (deltaX: number, deltaY: number, ctrlKey = false, metaKey = false) =>
      sheet.dispatchEvent('wheel', {
        deltaX,
        deltaY,
        ctrlKey,
        metaKey,
        clientX: 560,
        clientY: 600,
        cancelable: true,
        bubbles: true,
      });
    await wheel(0, 20);
    await wheel(-30, 0);
    await wheel(10, -5);
    const moved = await transform();
    expect(moved.x).toBeCloseTo(initial.x + 20);
    expect(moved.y).toBeCloseTo(initial.y - 15);
    expect(moved.z).toBe(1);
    const mac = platform === 'MacIntel';
    const key = mac ? 'Meta' : 'Control';
    await page.keyboard.down(key);
    await wheel(0, -24, !mac, mac);
    await page.keyboard.up(key);
    const zoomed = await transform();
    expect(zoomed.z).toBeGreaterThan(1);
    await wheel(0, 24, true);
    expect((await transform()).z).toBeCloseTo(1);
  });
}

async function geometry(page: Page) {
  const port = page.locator('[role=region][tabindex="0"]');
  return port.evaluate((el) => {
    const viewport = el.getBoundingClientRect();
    const labels = Array.from(
      el.querySelectorAll('button[aria-pressed], button[aria-describedby]'),
      (label) => label.getBoundingClientRect()
    );
    const clipped = labels.some(
      (r) =>
        r.left < viewport.left - 1 ||
        r.top < viewport.top - 1 ||
        r.right > viewport.right + 1 ||
        r.bottom > viewport.bottom + 1
    );
    const overlaps = labels.some((a, i) =>
      labels
        .slice(i + 1)
        .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
    );
    const crossings = [];
    for (const edge of el.querySelectorAll<SVGPathElement>('path[data-key]')) {
      const matrix = edge.getScreenCTM();
      if (!matrix) throw new Error('Missing path transform');
      const length = edge.getTotalLength();
      for (let d = 0; d < length; d += 3) {
        const { x, y } = edge.getPointAtLength(d).matrixTransform(matrix);
        if (labels.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) {
          crossings.push(edge.dataset.key);
          break;
        }
      }
    }
    return { clipped, overlaps, crossings };
  });
}

for (const mobile of [false, true]) {
  test(
    'only the lineage opens and survives locale history on ' + (mobile ? 'mobile' : 'desktop'),
    async ({ page }) => {
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
      );
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: mobile ? 'dark' : 'light' });
      await page.goto('/ru/catalog/Spinosaurus?tab=taxonomy');
      await page.getByRole('link', { name: 'Открыть в дереве эволюции' }).click();
      const region = page.locator('[role=region][tabindex="0"]');
      const snapshot = () =>
        region.evaluate((el) => ({
          transform: el.querySelector('div')?.style.transform,
          nodes: Array.from(el.querySelectorAll('div[data-key]'), (n) => [
            n.getAttribute('data-key'),
            n.getAttribute('data-active'),
            n.querySelector('[aria-expanded]')?.getAttribute('aria-expanded'),
          ]),
          selected: el.querySelector('[aria-pressed=true]')?.textContent,
        }));
      async function language(to: string) {
        if (mobile) await page.getByRole('button', { name: /Открыть меню|Open menu/ }).click();
        await page
          .getByRole(mobile ? 'dialog' : 'banner')
          .getByRole('button')
          .filter({ hasText: /English|Русский/ })
          .click();
        await page.locator('a[hreflang=' + to + ']:visible').click();
        await expect(page.locator('html')).toHaveAttribute('lang', to);
        await expect(region).toBeVisible();
      }
      await expect(vertex(page, 'Spinosaurus').locator('[aria-pressed=true]')).toBeInViewport();
      await expect(vertex(page, 'Apatodon')).toHaveCount(0);
      await expect(vertex(page, 'Oxalaia')).toBeAttached();
      const initial = await snapshot();
      await language('en');
      await expect.poll(snapshot).toEqual(initial);
      await language('ru');
      await expect.poll(snapshot).toEqual(initial);
      for (const [name, count] of Object.entries({
        Therizinosaurus: 62,
        Spinosaurus: 44,
        Tyrannosaurus: 77,
      })) {
        await find(page, name);
        await expect(region.locator('div[data-key]')).toHaveCount(count);
        const path = await page.locator('#taxon nav button').allTextContents();
        expect(
          await region
            .locator('div[data-active=true]')
            .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-key')))
        ).toEqual(path);
        expect(
          await region
            .locator('button[aria-label][aria-expanded=true]')
            .evaluateAll((nodes) => nodes.map((n) => n.parentElement?.getAttribute('data-key')))
        ).toEqual(path.slice(0, -1));
        const route = await region
          .locator('div[data-active=true]')
          .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().top));
        expect(new Set(route).size).toBeGreaterThan(2);
        for (const [level, y] of route.entries()) {
          if (level && level < route.length - 1)
            expect(y).toBeLessThanOrEqual(route[level - 1] ?? y);
        }
        expect((await snapshot()).transform).toContain('scale(1)');
        expect(await geometry(page)).toMatchObject({ overlaps: false, crossings: [] });
        const side = vertex(page, 'Ornithischia').locator('button[aria-label]');
        await side.press('Enter');
        await expect(vertex(page, 'Genasauria')).toBeAttached();
        await expect(region.locator('div[data-active=true]')).toHaveCount(path.length);
        expect(await geometry(page)).toMatchObject({ overlaps: false, crossings: [] });
        await side.press('Enter');
        await expect(vertex(page, 'Genasauria')).toHaveCount(0);
        await expect(region.locator('div[data-key]')).toHaveCount(count);
      }
      await vertex(page, 'Ornithischia').locator('button[aria-label]').press('Enter');
      await expect(vertex(page, 'Genasauria')).toBeAttached();
      await page.getByRole('button', { name: 'К выбору', exact: true }).click();
      await page.getByRole('button', { name: 'Увеличить' }).click();
      await region.press('ArrowDown');
      const ru = await snapshot();
      await language('en');
      await expect.poll(snapshot).toEqual(ru);
      await expect(page.locator('#selected-name a')).toHaveText('Tyrannosaurus');
      await region.press('ArrowRight');
      const en = await snapshot();
      expect(en.transform).not.toEqual(ru.transform);
      await language('ru');
      await expect.poll(snapshot).toEqual(en);
      await expect(page.locator('#selected-name a')).toHaveText('Тираннозавр');
      await page.goBack();
      await expect.poll(snapshot).toEqual(en);
      await page.goBack();
      await expect.poll(snapshot).toEqual(ru);
      await page.goForward();
      await expect.poll(snapshot).toEqual(en);
      await page.goForward();
      await expect.poll(snapshot).toEqual(en);
      await page.goto('/ru/evolution');
      await expect(region.locator('div[data-key]')).toHaveCount(8);
      await expect(page.locator('#taxon')).toHaveCount(0);
    }
  );
}

test('restores a search after animated zoom and locale navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '/ru/evolution');
  await find(page, 'Therizinosaurus');
  const sheet = page.locator('[role=region][tabindex="0"] > div');
  const transform = () => sheet.evaluate((el) => el.style.transform);
  await page.getByRole('button', { name: 'Увеличить' }).click();
  await expect.poll(transform).toContain('scale(1.25)');
  const saved = await transform();
  for (const locale of ['en', 'ru']) {
    await page
      .getByRole('banner')
      .getByRole('button')
      .filter({ hasText: /English|Русский/ })
      .click();
    await page.locator('a[hreflang=' + locale + ']:visible').click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(vertex(page, 'Therizinosaurus').locator('[aria-pressed=true]')).toBeInViewport();
    await expect.poll(transform).toBe(saved);
  }
});

test('only More reveals incertae sedis neighbours of a focused genus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/ru/evolution');
  await find(page, 'Spinosaurus');
  await expect(vertex(page, 'Oxalaia')).toBeAttached();
  const root = vertex(page, 'Dinosauria');
  const more = root.getByRole('button', { name: 'Ещё 5 родов' });
  await expect(more).toBeAttached();
  await expect(vertex(page, 'Apatodon')).toHaveCount(0);
  await more.press('Enter');
  await expect(vertex(page, 'Apatodon')).toBeAttached();
  await expect(vertex(page, 'Spinosaurus').locator('[aria-pressed=true]')).toBeAttached();
  await root.getByRole('button', { name: 'Скрыть роды' }).press('Enter');
  await expect(vertex(page, 'Apatodon')).toHaveCount(0);
  await root.locator('[aria-pressed]').press('Enter');
  await expect(more).toBeAttached();
  await find(page, 'Apatodon');
  await expect(root.getByRole('button', { name: 'Ещё 4 рода' })).toBeAttached();
  await expect(vertex(page, 'Chilesaurus')).toHaveCount(0);
  await root.getByRole('button', { name: 'Ещё 4 рода' }).click();
  await expect(vertex(page, 'Chilesaurus')).toBeAttached();
  await root.getByRole('button', { name: 'Скрыть роды' }).click();
  await expect(vertex(page, 'Apatodon').locator('[aria-pressed=true]')).toBeAttached();
});

test('clearing a keyboard search restores the field without choosing a taxon', async ({ page }) => {
  await ready(page, '/en/evolution');
  // The shell can be interactive before the tree registers its search shortcut.
  await expect(page.getByRole('button', { name: 'Dinosauria', exact: true })).toBeVisible();
  const field = page.getByRole('combobox');
  await page.keyboard.press('/');
  await expect(field).toBeFocused();
  await field.fill('Tyranno');
  await expect(page.getByRole('option').first()).toBeVisible();
  await field.press('ArrowDown');
  await expect(field).toHaveAttribute('aria-activedescendant', /hit-/);
  await field.press('Escape');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await field.press('Tab');
  const clear = page.getByRole('button', { name: 'Clear search' });
  await expect(clear).toBeFocused();
  await clear.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await expect(clear).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/evolution$/);
});
