import { expect, test } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { openRecipeGallery, publishRecipe, saveRecipeDraft, uploadRecipeImage } from './support/recipes.ts';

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
    await page.getByLabel('Promotion priority').fill(priority);
    await page.getByRole('button', { name: 'Promote recipe' }).click();
    await expect(page.getByRole('button', { name: 'Remove promotion' })).toBeVisible();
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
    await expect(featured.getByRole('img', { name: 'Plum cake slice' })).toBeVisible();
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
