import { expect, test } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { bounds, desktopWidth, expectPageFits, expectTapTarget, phoneWidth, resize } from './support/layout.ts';
import { openRecipeGallery, saveRecipeDraft, uploadRecipeImage } from './support/recipes.ts';

test('editing and Admin forms have room on desktop and stack on phones without losing long content', async ({ page }) => {
  const longWord = 'Lingonberry'.repeat(6);
  const category = `Seasonal ${longWord}`;
  const title = `Fresh ${longWord}`;
  await resize(page, desktopWidth);
  await page.goto('/profile');
  const account = await bounds(page.getByRole('region', { name: 'Your account' }));
  await addCategory(page, category);
  const categoryPanel = page.getByRole('region', { name: 'Manage categories' });
  expect((await bounds(categoryPanel)).width).toBeGreaterThan(account.width);
  await resize(page, phoneWidth);
  await expectPageFits(page);
  await saveRecipeDraft(page, title, category);
  const prep = page.getByLabel('Prep time (minutes)');
  const cook = page.getByLabel('Cook time (minutes)');
  expect((await bounds(cook)).y).toBeGreaterThan((await bounds(prep)).y);
  await page.getByLabel('Annotation (optional)').fill(longWord);
  await page.getByRole('combobox', { name: 'Theme' }).selectOption({ label: 'Dark' });
  await expect(page.getByLabel('Annotation (optional)')).toHaveValue(longWord);
  await expectPageFits(page);
  await resize(page, desktopWidth);
  expect((await bounds(page.getByLabel('Recipe title'))).width).toBeGreaterThan(account.width);
  expect((await bounds(page.getByLabel('Step 1 instructions'))).width).toBeGreaterThan(account.width);
  const gallery = await openRecipeGallery(page);
  try {
    await resize(gallery, phoneWidth);
    await uploadRecipeImage(gallery, 'Fresh berries', 'purple');
    await expectPageFits(gallery);
    await expectTapTarget(gallery.getByRole('button', { name: 'Save alt text' }));
  } finally {
    await gallery.close();
  }
  await resize(page, phoneWidth);
  await page.getByRole('button', { name: 'Publish recipe' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText(`2 Pears (${longWord})`)).toBeVisible();
  await expectPageFits(page);
  await page.getByRole('button', { name: 'Add to Favorites' }).click();
  await expect(page.getByRole('button', { name: 'Remove from Favorites' })).toBeVisible();
  for (const path of ['/favorites', '/recipes/drafts', '/recipes']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: title })).toBeVisible();
    await expectPageFits(page);
  }
});
