import { expect, test } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { bounds, desktopBreakpoint, expectPageFits, expectTapTarget, phoneWidth, resize, tabletBreakpoint } from './support/layout.ts';
import { openRecipeGallery, promoteRecipe, publishRecipe, saveRecipeDraft, uploadRecipeImage } from './support/recipes.ts';

test('Featured orders promotions by priority and leaves ten other places in Latest', async ({ page, browser }) => {
  const category = 'Landing page selections';
  await addCategory(page, category);
  const oldest = await publishRecipe(page, 'Autumn apple cake', category);
  for (const fruit of ['Apricot', 'Cherry', 'Date', 'Fig', 'Kiwi', 'Lemon', 'Peach', 'Pear', 'Plum', 'Quince']) {
    await publishRecipe(page, `${fruit} sorbet`, category);
  }
  const newer = await publishRecipe(page, 'Autumn pear cake', category);
  await saveRecipeDraft(page, 'Autumn plum cake', category);
  const gallery = await openRecipeGallery(page);
  await uploadRecipeImage(gallery, 'Plum cake slice', 'purple');
  await gallery.close();
  await page.getByRole('button', { name: 'Publish recipe' }).click();
  await expect(page.getByRole('heading', { name: 'Autumn plum cake' })).toBeVisible();
  const newest = page.url();

  for (const [url, priority] of [[newest, '10'], [newer, '10'], [oldest, '100']]) {
    await page.goto(url);
    await promoteRecipe(page, priority);
  }

  const visitor = await browser.newPage({ storageState: { cookies: [], origins: [] } });
  try {
    const featured = visitor.getByRole('region', { name: 'Featured recipes' });
    const latest = visitor.getByRole('region', { name: 'Latest recipes' });
    const cakes = featured.getByRole('link', { name: /^Autumn/ });
    await visitor.goto('/');
    await expect(visitor.getByRole('heading')).toHaveText(['Featured recipes', 'Latest recipes']);
    await expect(cakes).toHaveText(['Autumn apple cake', 'Autumn plum cake', 'Autumn pear cake']);
    await expect(latest.getByRole('link')).toHaveCount(10);
    await expect(latest.getByRole('link', { name: /^Autumn/ })).toHaveCount(0);
    const cover = featured.getByRole('img', { name: 'Plum cake slice' });
    const coverRatio = 4 / 3;
    for (const [width, columns] of [
      [phoneWidth, 1], [tabletBreakpoint - 1, 1], [tabletBreakpoint, 2],
      [desktopBreakpoint - 1, 2], [desktopBreakpoint, 3]
    ]) {
      await resize(visitor, width);
      await expectPageFits(visitor);
      for (const section of [featured, latest]) {
        const cards = section.getByRole('listitem');
        const firstRow = await cards.evaluateAll(items => {
          const tops = items.map(item => item.getBoundingClientRect().top);
          return tops.filter(top => top === tops[0]).length;
        });
        expect(firstRow).toBe(columns);
      }
      const photo = await bounds(cover);
      expect(photo.width / photo.height).toBeCloseTo(coverRatio);
      await expectTapTarget(cakes.first());
      const apple = await bounds(cakes.first());
      const plum = await bounds(cakes.nth(1));
      const cards = featured.getByRole('listitem');
      expect(apple.y - (await bounds(cards.first())).y).toBeCloseTo(plum.y - (await bounds(cards.nth(1))).y, 0);
    }
    await cakes.filter({ hasText: 'plum' }).click();
    await expect(visitor).toHaveURL(newest);
    await expect(visitor.getByLabel('Promotion priority')).toHaveCount(0);
    await expect(visitor.getByRole('button', { name: 'Remove promotion' })).toHaveCount(0);
    const denied = await visitor.request.post(newest, {
      headers: { origin: new URL(newest).origin }, form: { intent: 'remove-promotion' }
    });
    expect(denied.status()).toBe(401);

    await page.getByLabel('Promotion priority').fill('1');
    await page.getByRole('button', { name: 'Update priority' }).click();
    await page.getByRole('link', { name: 'Disher', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Featured recipes' }).getByRole('link', { name: /^Autumn/ }))
      .toHaveText(['Autumn plum cake', 'Autumn pear cake', 'Autumn apple cake']);
    await visitor.getByRole('link', { name: 'Browse recipes' }).click();
    const catalog = visitor.getByRole('region', { name: 'Published recipes' });
    await expect(catalog.getByRole('link', { name: /^Autumn/ }))
      .toHaveText(['Autumn apple cake', 'Autumn pear cake', 'Autumn plum cake']);
  } finally {
    await visitor.close();
  }
});
