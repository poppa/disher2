import { expect, test } from '@playwright/test';
import { legacyRecipe } from './support/legacy-recipe.ts';

test('the upgrade preserves a published recipe UUID link and its ingredient order', async ({ page }) => {
  const response = await page.goto(`/recipes/${legacyRecipe.id}`);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/recipes\/archived-artsoppa$/);
  await expect(page.getByRole('heading', { name: legacyRecipe.title })).toBeVisible();
  const ingredients = page.getByRole('region', { name: 'Ingredients', exact: true });
  await expect(ingredients.getByRole('heading')).toHaveText(['Ingredients']);
  await expect(ingredients.getByRole('listitem')).toHaveText(['4 dl Peas', 'Salt to taste']);
});
