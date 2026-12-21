import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { signIn } from './support/sign-in.ts';

async function publishRecipe(page: Page, title: string, category: string) {
  await page.getByRole('link', { name: 'Recipe drafts' }).click();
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
  await page.getByRole('button', { name: 'Publish recipe' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  return page.url();
}

test('a saved edit goes live at the same link and an invalid edit preserves the published recipe', async ({
  page, browser, request
}) => {
  await addCategory(page, 'Fruit dishes');
  const author = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const ownerPage = await author.newPage();
    const publicPage = await visitor.newPage();
    await signIn(ownerPage, request, `author-${randomUUID()}@example.test`);
    const publicUrl = await publishRecipe(ownerPage, 'Sliced pears', 'Fruit dishes');

    const edit = ownerPage.getByRole('link', { name: 'Edit recipe' });
    await expect(edit).toBeVisible();
    await edit.click();
    await ownerPage.getByRole('textbox', { name: 'Recipe title' }).fill('Pears for two');
    await ownerPage.getByRole('textbox', { name: 'Step 1 instructions' }).fill('Core and slice the pears.');
    await ownerPage.getByRole('button', { name: 'Save changes' }).click();
    await expect(ownerPage).toHaveURL(publicUrl);

    expect((await publicPage.goto(publicUrl))?.status()).toBe(200);
    await expect(publicPage.getByRole('heading', { name: 'Pears for two' })).toBeVisible();
    await expect(publicPage.getByText('Core and slice the pears.')).toBeVisible();
    await expect(publicPage.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0);

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click();
    await ownerPage.getByRole('textbox', { name: 'Recipe title' }).fill('Unfinished correction');
    await ownerPage.getByRole('button', { name: 'Remove step' }).click();
    await ownerPage.getByRole('button', { name: 'Save changes' }).click();
    await expect(ownerPage.getByRole('alert')).toHaveText('Add at least one preparation step.');
    await expect(ownerPage.getByRole('textbox', { name: 'Recipe title' })).toHaveValue('Unfinished correction');

    await publicPage.reload();
    await expect(publicPage.getByRole('heading', { name: 'Pears for two' })).toBeVisible();
    await expect(publicPage.getByText('Core and slice the pears.')).toBeVisible();
  } finally {
    await visitor.close();
    await author.close();
  }
});

test('an owner can unpublish, republish at the same link, and delete the returned draft', async ({
  page, browser, request
}) => {
  await addCategory(page, 'Pear desserts');
  const author = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const ownerPage = await author.newPage();
    const publicPage = await visitor.newPage();
    await signIn(ownerPage, request, `author-${randomUUID()}@example.test`);
    const publicUrl = await publishRecipe(ownerPage, 'Pear dessert', 'Pear desserts');
    expect((await publicPage.goto(publicUrl))?.status()).toBe(200);
    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click();
    const unpublish = ownerPage.getByRole('button', { name: 'Unpublish recipe' });
    await expect(unpublish).toBeVisible();
    await ownerPage.getByRole('textbox', { name: 'Recipe title' }).fill('Unsaved edit');
    await unpublish.click();

    await expect(ownerPage.getByRole('status')).toHaveText('Recipe unpublished.');
    const draftUrl = ownerPage.url();
    await expect(ownerPage.getByRole('textbox', { name: 'Recipe title' })).toHaveValue('Pear dessert');
    expect((await publicPage.reload())?.status()).toBe(404);

    await ownerPage.getByRole('textbox', { name: 'Recipe title' }).fill('Fresh pears');
    await ownerPage.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(ownerPage).toHaveURL(publicUrl);
    expect((await publicPage.reload())?.status()).toBe(200);
    await expect(publicPage.getByRole('heading', { name: 'Fresh pears' })).toBeVisible();

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click();
    await ownerPage.getByRole('button', { name: 'Unpublish recipe' }).click();
    await ownerPage.getByText('Delete draft', { exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Delete draft permanently' }).click();
    await expect(ownerPage.getByRole('status')).toHaveText('Draft deleted.');
    await expect(ownerPage.getByRole('link', { name: 'Fresh pears' })).toHaveCount(0);
    expect((await ownerPage.goto(draftUrl))?.status()).toBe(404);
    expect((await publicPage.reload())?.status()).toBe(404);
  } finally {
    await visitor.close();
    await author.close();
  }
});

test('an Admin manages another owner’s recipe while a different User cannot', async ({
  page, browser, request
}) => {
  await addCategory(page, 'Shared desserts');
  const author = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const other = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const ownerPage = await author.newPage();
    const otherPage = await other.newPage();
    const ownerEmail = `author-${randomUUID()}@example.test`;
    await signIn(ownerPage, request, ownerEmail);
    const publicUrl = await publishRecipe(ownerPage, 'Honey pears', 'Shared desserts');
    await signIn(otherPage, request, `reader-${randomUUID()}@example.test`);
    await otherPage.goto(publicUrl);
    await expect(otherPage.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0);

    await page.goto('/');
    await page.getByRole('link', { name: 'Recipe drafts' }).click();
    const published = page.getByRole('region', { name: 'Published recipes' });
    const publishedEntry = published.getByRole('listitem').filter({ hasText: 'Honey pears' });
    await expect(publishedEntry).toContainText(ownerEmail);
    await publishedEntry.getByRole('link', { name: 'Honey pears' }).click();
    await expect(page.getByRole('textbox', { name: 'Recipe title' })).toHaveValue('Honey pears');

    const publishedEditorUrl = page.url();
    expect((await otherPage.goto(publishedEditorUrl))?.status()).toBe(404);
    const publishedRevision = await page.locator('input[name=revision]').inputValue();
    const headers = { origin: new URL(publicUrl).origin };
    const unauthorized = await otherPage.request.post(publishedEditorUrl, {
      headers, form: { revision: publishedRevision, intent: 'unpublish' }
    });
    expect(unauthorized.status()).toBe(404);
    const deletePublished = await page.request.post(publishedEditorUrl, {
      headers, form: { revision: publishedRevision, intent: 'delete-draft' }
    });
    expect(deletePublished.status()).toBe(400);

    await page.getByRole('button', { name: 'Unpublish recipe' }).click();
    await expect(page.getByRole('status')).toHaveText('Recipe unpublished.');
    const draftUrl = page.url();
    const draftRevision = await page.locator('input[name=revision]').inputValue();
    expect((await otherPage.goto(publicUrl))?.status()).toBe(404);
    expect((await otherPage.goto(draftUrl))?.status()).toBe(404);
    const unauthorizedDelete = await otherPage.request.post(draftUrl, {
      headers, form: { revision: draftRevision, intent: 'delete-draft' }
    });
    expect(unauthorizedDelete.status()).toBe(404);

    await page.getByRole('link', { name: 'Back to drafts' }).click();
    const draftEntry = page.getByRole('listitem').filter({ hasText: 'Honey pears' });
    await expect(draftEntry).toContainText(ownerEmail);
    await draftEntry.getByRole('link', { name: 'Honey pears' }).click();
    await page.getByRole('textbox', { name: 'Recipe title' }).fill('Pears with honey');
    await page.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(page).toHaveURL(publicUrl);

    await ownerPage.goto('/');
    await ownerPage.getByRole('link', { name: 'Recipe drafts' }).click();
    await ownerPage.getByRole('region', { name: 'Published recipes' }).getByRole('link', { name: 'Pears with honey' }).click();
    await expect(ownerPage.getByRole('button', { name: 'Unpublish recipe' })).toBeVisible();
    await page.getByRole('link', { name: 'Edit recipe' }).click();
    await page.getByRole('button', { name: 'Unpublish recipe' }).click();
    await page.getByText('Delete draft', { exact: true }).click();
    await page.getByRole('button', { name: 'Delete draft permanently' }).click();
    await expect(page.getByRole('status')).toHaveText('Draft deleted.');
    expect((await ownerPage.goto(draftUrl))?.status()).toBe(404);
  } finally {
    await other.close();
    await author.close();
  }
});
