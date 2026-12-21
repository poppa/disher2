import { expect, type Page } from '@playwright/test';

export async function saveRecipeDraft(page: Page, title: string, category: string) {
  await page.goto('/recipes/drafts');
  await page.getByRole('link', { name: 'New draft' }).click();
  await page.getByRole('textbox', { name: 'Recipe title' }).fill(title);
  await page.getByLabel('Category', { exact: true }).selectOption({ label: category });
  await page.getByRole('button', { name: 'Add ingredient' }).click();
  const ingredient = page.getByRole('group', { name: 'Ingredient 1' });
  await ingredient.getByLabel('Name', { exact: true }).fill('Pears');
  await ingredient.getByLabel('Quantity type').selectOption('count');
  await ingredient.getByLabel('Amount').fill('2');
  await page.getByRole('button', { name: 'Add step' }).click();
  await page.getByRole('textbox', { name: 'Step 1 instructions' }).fill('Slice the pears.');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('status')).toHaveText('Draft saved.');
}

export async function publishRecipe(page: Page, title: string, category: string) {
  await saveRecipeDraft(page, title, category);
  await page.getByRole('button', { name: 'Publish recipe' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  return page.url();
}
