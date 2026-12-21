import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support/sign-in.ts';

async function addCategory(page: Page, name: string, parent = 'Top level') {
  await page.goto('/admin/categories');
  await page.getByRole('textbox', { name: 'Category name' }).fill(name);
  await page.getByLabel('Parent category').selectOption({ label: parent });
  await page.getByRole('button', { name: 'Add category' }).click();
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
}

test('a User can categorize a draft and publish it for a Visitor', async ({ page, browser, request }) => {
  await addCategory(page, 'Soups');
  await addCategory(page, 'Vegetable soups', 'Soups');

  const author = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const editor = await author.newPage();
    const publicPage = await visitor.newPage();
    await signIn(editor, request, `author-${randomUUID()}@example.test`);
    await editor.getByRole('link', { name: 'Recipe drafts' }).click();
    await editor.getByRole('link', { name: 'New draft' }).click();
    await editor.getByRole('textbox', { name: 'Recipe title' }).fill('Tomato soup');
    await editor.getByRole('button', { name: 'Save draft' }).click();
    await expect(editor.getByRole('status')).toHaveText('Draft saved.');

    const draftUrl = new URL(editor.url());
    const publicUrl = new URL(draftUrl.pathname.replace('/drafts/', '/'), draftUrl);
    await editor.getByLabel('Category', { exact: true }).selectOption({ label: 'Soups › Vegetable soups' });
    await editor.getByRole('button', { name: 'Save draft' }).click();
    await expect(editor.getByLabel('Category', { exact: true }).locator('option:checked')).toHaveText('Soups › Vegetable soups');

    await page.getByRole('button', { name: 'Delete category' }).click();
    await expect(page.getByRole('alert')).toHaveText('Move the assigned recipes before deleting this category.');

    await editor.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(editor.getByRole('alert')).toHaveText('Add at least one ingredient.');
    expect((await publicPage.goto(publicUrl.href))?.status()).toBe(404);

    await editor.getByLabel('Category', { exact: true }).selectOption({ label: 'Soups' });
    await editor.getByRole('button', { name: 'Add ingredient' }).click();
    const stock = editor.getByRole('group', { name: 'Ingredient 1' });
    await stock.getByLabel('Name', { exact: true }).fill('Veal stock');
    await stock.getByLabel('Amount').fill('1½');
    await stock.getByLabel('Unit').selectOption('dl');
    await editor.getByRole('button', { name: 'Add ingredient' }).click();
    const salt = editor.getByRole('group', { name: 'Ingredient 2' });
    await salt.getByLabel('Name', { exact: true }).fill('Salt');
    await salt.getByLabel('Quantity type').selectOption('qualitative');
    await salt.getByLabel('Amount').fill('to taste');
    await editor.getByRole('button', { name: 'Add step' }).click();
    await editor.getByRole('textbox', { name: 'Step 1 instructions' }).fill('Heat the stock.');
    await editor.getByRole('button', { name: 'Add step' }).click();
    await editor.getByRole('textbox', { name: 'Step 2 instructions' }).fill('Add salt to taste.');

    await editor.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(editor).toHaveURL(publicUrl.href);
    expect((await publicPage.goto(publicUrl.href))?.status()).toBe(200);
    await expect(publicPage.getByRole('heading', { name: 'Tomato soup' })).toBeVisible();
    await expect(publicPage.getByText('Soups', { exact: true })).toBeVisible();
    await expect(publicPage.getByRole('region', { name: 'Ingredients' }).getByRole('listitem'))
      .toHaveText(['1½ dl Veal stock', 'Salt to taste']);
    await expect(publicPage.getByRole('region', { name: 'Preparation steps' }).getByRole('listitem'))
      .toHaveText(['Heat the stock.', 'Add salt to taste.']);

    await editor.goto('/recipes/drafts');
    await expect(editor.getByRole('link', { name: 'Tomato soup' })).toHaveCount(0);
  } finally {
    await visitor.close();
    await author.close();
  }
});
