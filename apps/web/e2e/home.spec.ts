import { expect, ready, test } from './browser';

for (const locale of ['ru', 'en']) {
  test('links the daily artwork, credits and record in ' + locale, async ({ page }) => {
    await ready(page, '/' + locale);
    const hero = page.getByRole('article');
    const genus = await hero.getAttribute('data-genus');
    if (!genus) throw new Error('Missing daily genus');
    const image = hero.locator('img');
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((img) => (img instanceof HTMLImageElement ? img.naturalWidth : 0)))
      .toBeGreaterThan(0);
    await expect(hero.locator('[data-illustration]')).toHaveAttribute(
      'data-illustration',
      new RegExp('^' + genus.toLowerCase() + '-')
    );
    const summary = hero.locator('summary');
    await summary.press('Enter');
    await expect(hero.locator('a[href^="https://commons.wikimedia.org/wiki/File:"]')).toBeVisible();
    await summary.press('Enter');
    const href = '/' + locale + '/catalog/' + genus;
    await hero
      .getByRole('link', { name: locale === 'ru' ? 'Узнать больше' : 'Learn more', exact: true })
      .press('Enter');
    await expect(page).toHaveURL(href);
  });
}

test('keeps the about section static with either motion preference', async ({ page }) => {
  await ready(page, '/ru');
  const about = page.locator('#about');
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion });
    await about.scrollIntoViewIfNeeded();
    await expect(about).not.toHaveAttribute('data-motion', '');
    await expect(about.locator('p')).toHaveCount(2);
    await expect(about.locator('p').first()).toHaveCSS('opacity', '1');
    await expect(about.locator('div')).toHaveCSS('position', 'static');
  }
  await expect(page.getByRole('heading', { name: 'Новости палеонтологии' })).toHaveCount(0);
});

for (const locale of ['en', 'ru']) {
  test(
    'updates the landscape and exploration links for the selected species in ' + locale,
    async ({ page }) => {
      await ready(page, '/' + locale);
      const article = page.getByRole('article');
      const links = page.locator('main nav');
      const dates = article.locator('button:has(time)');
      await dates.nth(1).press('Enter');
      await expect(article.locator('[data-fact]')).toBeVisible();
      const genus = await article.getAttribute('data-genus');
      const era = article.locator('[data-period]');
      await expect(era).toHaveAttribute('data-period', /Jurassic|Cretaceous|Triassic/);
      const period = await era.getAttribute('data-period');
      await expect(era).toHaveCSS(
        'background-image',
        new RegExp('/' + period?.toLowerCase() + '[.]webp')
      );
      await expect(links.locator('a[href*="/evolution?"]')).toHaveAttribute(
        'href',
        '/' + locale + '/evolution?genus=' + genus
      );
      await expect(links.locator('a[href$="/catalog"]')).toHaveAttribute(
        'href',
        '/' + locale + '/catalog'
      );
      const time = links.locator('a[href*="/periods#"]');
      await expect(time).toHaveAttribute(
        'href',
        new RegExp('/' + locale + '/periods#layer=.*' + period + '$')
      );
      await time.press('Enter');
      await expect(page).toHaveURL(new RegExp('/' + locale + '/periods#layer=.*' + period + '$'));
      await expect(page.locator('#b-trail button').first()).toBeVisible();
    }
  );
}

test('uses the illustrated species for the Triassic panorama and falls back on ambiguous dates', async ({
  page,
}) => {
  await ready(page, '/en');
  const days = page.locator('article button:has(time)');
  for (const [index, epochKeys] of [
    [1, ['Late Triassic']],
    [2, ['Late Jurassic', 'Early Cretaceous']],
  ] as const) {
    const day = days.nth(index);
    const genus = await day.locator('strong').innerText();
    await page.route(
      '**/genera/' + genus + '?lang=en',
      async (route) => {
        const response = await route.fetch();
        const json = await response.json();
        for (const species of json.species) species.period.epochKeys = epochKeys;
        await route.fulfill({ response, json });
      },
      { times: 1 }
    );
    await day.click();
    await expect(page.locator('[data-fact]')).toBeVisible();
    const scene = page.locator('article > div').first();
    await expect(scene).toHaveCSS(
      'background-image',
      index === 1 ? /triassic[.]webp/ : /dawn[.]webp/
    );
    await expect(page.locator('main nav a[href*="/periods"]')).toHaveAttribute(
      'href',
      index === 1 ? '/en/periods#layer=Late%20Triassic' : '/en/periods'
    );
  }
});

test('switches days, measures the chosen animal and moves the magnifier', async ({ page }) => {
  await ready(page, '/en');
  const hero = page.getByRole('article');
  const days = hero.locator('button:has(time)');
  await expect(days).toHaveCount(5);
  await expect(days.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(hero.getByRole('button', { name: 'Refresh data' })).toHaveCount(0);
  await days.nth(1).press('Enter');
  await expect(days.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(hero.locator('[data-fact]')).toBeVisible();
  if ((await hero.getAttribute('data-genus')) === 'Triceratops') {
    await days.nth(2).click();
  }
  const genus = await hero.getAttribute('data-genus');
  await expect(hero.getByRole('link', { name: 'Learn more', exact: true })).toHaveAttribute(
    'href',
    '/en/catalog/' + genus
  );
  await hero.getByRole('button', { name: /Compare sizes ·/ }).click();
  const lens = hero.getByRole('button', { name: 'Magnifier' });
  await lens.click();
  const diagram = hero.locator('svg[role=img]');
  await expect(diagram).toBeFocused();
  await expect(diagram.locator('text[text-anchor=end]')).toHaveText(/^(16|24)\s*m$/);
  const ticks = diagram.locator('text');
  const end = genus === 'Brachiosaurus' ? 24 : 16;
  await expect(ticks).toHaveText(
    Array.from({ length: end / 2 + 1 }, (_, i) => (i * 2 === end ? end + ' m' : String(i * 2)))
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(ticks).toHaveText(
    Array.from({ length: end / 4 + 1 }, (_, i) => (i * 4 === end ? end + ' m' : String(i * 4)))
  );
  const zoom = diagram.locator('use[transform]');
  const start = await zoom.getAttribute('transform');
  await diagram.press('ArrowRight');
  await expect(zoom).not.toHaveAttribute('transform', String(start));
  await diagram.press('Escape');
  await expect(lens).toBeFocused();
  await expect(lens).toHaveAttribute('aria-pressed', 'false');
  await days.first().click();
  await expect(hero.getByRole('button', { name: 'Scale', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await hero.getByRole('button', { name: 'Panorama' }).click();
  await expect(hero.locator('img')).toBeVisible();
});
