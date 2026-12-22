import { expect, test } from '@playwright/test';
import { adminStorageState } from './support/admin-state.ts';
import { legacyRecipe, neverPublishedStew, unpublishedBarley, unpublishedBroth } from './support/legacy-recipe.ts';
import { promoteRecipe } from './support/recipes.ts';

test('the upgrade preserves a published recipe UUID link and its ingredient order', async ({ page }) => {
  const response = await page.goto(`/recipes/${legacyRecipe.id}`);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/recipes\/archived-artsoppa$/);
  await expect(page.getByRole('heading', { name: legacyRecipe.title })).toBeVisible();
  const ingredients = page.getByRole('region', { name: 'Ingredients', exact: true });
  await expect(ingredients.getByRole('heading')).toHaveText(['Ingredients']);
  await expect(ingredients.getByRole('listitem')).toHaveText(['4 dl Peas', 'Salt to taste']);
});

test('Latest preserves publication order across the upgrade, edits and republication', async ({ page, browser }) => {
  const admin = await browser.newPage({ storageState: adminStorageState });
  const latest = page.getByRole('region', { name: 'Latest recipes' });
  try {
    await page.goto('/');
    await expect(latest.getByRole('link')).toHaveText([legacyRecipe.title]);
    await expect(latest.getByText('Archived recipes')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Featured recipes' })).toHaveCount(0);
    await latest.getByRole('link').click();
    await expect(page).toHaveURL('/recipes/archived-artsoppa');

    await admin.goto(page.url());
    await expect(admin.getByLabel('Promotion priority')).toHaveValue('1');
    await promoteRecipe(admin);
    await page.getByRole('link', { name: 'Disher', exact: true }).click();
    const featured = page.getByRole('region', { name: 'Featured recipes' });
    await expect(featured.getByRole('link')).toHaveText([legacyRecipe.title]);
    await expect(latest).toHaveCount(0);

    await admin.getByRole('link', { name: 'Edit recipe' }).click();
    await admin.getByRole('button', { name: 'Unpublish recipe' }).click();
    await expect(admin.getByRole('status')).toHaveText('Recipe unpublished.');
    await page.goto('/');
    await expect(page.getByText('No published recipes yet.')).toBeVisible();
    await expect(latest).toHaveCount(0);

    for (const recipe of [neverPublishedStew, legacyRecipe, unpublishedBarley, unpublishedBroth]) {
      await admin.goto(`/recipes/drafts/${recipe.id}`);
      await admin.getByRole('button', { name: 'Publish recipe' }).click();
      await expect(admin.getByRole('heading', { name: recipe.title })).toBeVisible();
    }
    await admin.goto(`/recipes/${unpublishedBroth.id}/edit`);
    await admin.getByLabel('Description').fill('Revised broth.');
    await admin.getByRole('button', { name: 'Save changes' }).click();
    await expect(admin.getByText('Revised broth.')).toBeVisible();
    await page.reload();
    await expect(featured).toHaveCount(0);
    const expectedOrder = [neverPublishedStew.title, legacyRecipe.title, unpublishedBarley.title, unpublishedBroth.title];
    await expect(latest.getByRole('link')).toHaveText(expectedOrder);

    await promoteRecipe(admin);
    await page.reload();
    await expect(featured.getByRole('link')).toHaveText([unpublishedBroth.title]);
    await admin.getByRole('button', { name: 'Remove promotion' }).click();
    await page.reload();
    await expect(featured).toHaveCount(0);
    await expect(latest.getByRole('link')).toHaveText(expectedOrder);
  } finally {
    await admin.close();
  }
});
