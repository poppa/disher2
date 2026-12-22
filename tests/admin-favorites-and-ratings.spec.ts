import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { addCategory } from './support/categories.ts';
import { publishRecipe } from './support/recipes.ts';
import { signIn } from './support/sign-in.ts';

async function saveRating(page: Page, rating: string) {
  await page.getByLabel('Your rating').selectOption(rating);
  await page.getByRole('button', { name: 'Save rating', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove rating', exact: true })).toBeVisible();
  await expect(page.getByLabel('Your rating')).toHaveValue(rating);
}

test('favorites and individual ratings are private and follow publication changes', async ({ page, browser, request }) => {
  const author = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const reader = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const ownerPage = await author.newPage();
    const readerPage = await reader.newPage();
    const publicPage = await visitor.newPage();
    await signIn(ownerPage, request, `rating-author-${randomUUID()}@example.test`);
    await signIn(readerPage, request, `rating-reader-${randomUUID()}@example.test`);
    const title = 'Favorite baked pears';
    const category = 'Reader favorites';
    await addCategory(page, category);
    const publishedUrl = await publishRecipe(ownerPage, title, category);

    await ownerPage.getByRole('button', { name: 'Add to Favorites', exact: true }).click();
    await expect(ownerPage.getByRole('button', { name: 'Remove from Favorites', exact: true })).toBeVisible();
    await expect(ownerPage.getByText('No ratings yet', { exact: true })).toBeVisible();
    await ownerPage.getByRole('link', { name: 'View Favorites', exact: true }).click();
    await expect(ownerPage.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
    await ownerPage.getByRole('link', { name: title, exact: true }).click();
    await saveRating(ownerPage, '3.5');
    await expect(ownerPage.getByText('3.5 out of 5 · 1 rating', { exact: true })).toBeVisible();

    await readerPage.getByRole('link', { name: 'Favorites', exact: true }).click();
    await expect(readerPage.getByText('No favorite recipes yet.', { exact: true })).toBeVisible();
    await readerPage.goto(publishedUrl);
    await expect(readerPage.getByLabel('Your rating')).toHaveValue('');
    await saveRating(readerPage, '2');
    await expect(readerPage.getByText('2.8 out of 5 · 2 ratings', { exact: true })).toBeVisible();
    await expect(readerPage.getByRole('button', { name: 'Add to Favorites', exact: true })).toBeVisible();
    await saveRating(readerPage, '4.5');
    await expect(readerPage.getByText('4.0 out of 5 · 2 ratings', { exact: true })).toBeVisible();

    await publicPage.goto('/favorites');
    await expect(publicPage).toHaveURL('/profile');
    await expect(publicPage.getByRole('heading', { name: 'Sign in to Disher' })).toBeVisible();
    await publicPage.goto(publishedUrl);
    await expect(publicPage.getByText('4.0 out of 5 · 2 ratings', { exact: true })).toBeVisible();
    await expect(publicPage.getByLabel('Your rating')).toHaveCount(0);
    await expect(publicPage.getByRole('button', { name: 'Add to Favorites', exact: true })).toHaveCount(0);

    await ownerPage.reload();
    await expect(ownerPage.getByLabel('Your rating')).toHaveValue('3.5');
    await ownerPage.getByRole('button', { name: 'Remove from Favorites', exact: true }).click();
    await expect(ownerPage.getByRole('button', { name: 'Add to Favorites', exact: true })).toBeVisible();
    await expect(ownerPage.getByLabel('Your rating')).toHaveValue('3.5');
    await readerPage.getByRole('button', { name: 'Add to Favorites', exact: true }).click();
    await expect(readerPage.getByRole('button', { name: 'Remove from Favorites', exact: true })).toBeVisible();

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click();
    await ownerPage.getByRole('button', { name: 'Unpublish recipe' }).click();
    await expect(ownerPage.getByRole('status')).toHaveText('Recipe unpublished.');
    await readerPage.getByRole('link', { name: 'View Favorites', exact: true }).click();
    await expect(readerPage.getByText('No favorite recipes yet.', { exact: true })).toBeVisible();
    expect((await publicPage.reload())?.status()).toBe(404);
    const unpublishedRating = await readerPage.request.post(publishedUrl, {
      headers: { origin: new URL(publishedUrl).origin }, form: { intent: 'save-rating', rating: '5' }
    });
    expect(unpublishedRating.status()).toBe(404);

    await ownerPage.getByRole('button', { name: 'Publish recipe' }).click();
    await expect(ownerPage.getByLabel('Your rating')).toHaveValue('3.5');
    await readerPage.reload();
    await readerPage.getByRole('link', { name: title, exact: true }).click();
    await expect(readerPage.getByLabel('Your rating')).toHaveValue('4.5');
    await expect(readerPage.getByRole('button', { name: 'Remove from Favorites', exact: true })).toBeVisible();
    await readerPage.getByRole('button', { name: 'Remove rating', exact: true }).click();
    await expect(readerPage.getByLabel('Your rating')).toHaveValue('');
    await expect(readerPage.getByRole('button', { name: 'Remove from Favorites', exact: true })).toBeVisible();
    await publicPage.reload();
    await expect(publicPage.getByText('3.5 out of 5 · 1 rating', { exact: true })).toBeVisible();

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click();
    await ownerPage.getByRole('button', { name: 'Unpublish recipe' }).click();
    await ownerPage.getByText('Delete draft', { exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Delete draft permanently' }).click();
    await expect(ownerPage.getByRole('status')).toHaveText('Draft deleted.');
    await readerPage.goto('/favorites');
    await expect(readerPage.getByText('No favorite recipes yet.', { exact: true })).toBeVisible();
    await publishRecipe(ownerPage, title, category);
    await expect(ownerPage.getByText('No ratings yet', { exact: true })).toBeVisible();
    expect((await publicPage.reload())?.status()).toBe(404);
  } finally {
    await author.close();
    await reader.close();
    await visitor.close();
  }
});
