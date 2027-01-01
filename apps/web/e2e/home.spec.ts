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
    await hero.locator('a[href="' + href + '"]').press('Enter');
    await expect(page).toHaveURL(href);
  });
}

test('keeps the story readable when motion is turned off mid-scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await ready(page, '/ru');
  const story = page.locator('#about');
  await expect(story).toHaveAttribute('data-motion', '');
  await story.evaluate((el) =>
    window.scrollTo({
      top:
        window.scrollY +
        el.getBoundingClientRect().top +
        (el.getBoundingClientRect().height - innerHeight) / 2,
      behavior: 'instant',
    })
  );
  const words = story.locator('p span > span');
  await expect(words.first()).toHaveCSS('opacity', '1');
  await expect(words.last()).not.toHaveCSS('opacity', '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(story).not.toHaveAttribute('data-motion', '');
  await expect(words.last()).toHaveCSS('opacity', '1');
  await expect(page.locator('main section a[href^="https://"]')).toHaveCount(3);
});
