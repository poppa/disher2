import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support/sign-in.ts';

async function addCategory(page: Page, name: string, parent: string) {
  await page.goto('/admin/categories');
  await page.getByRole('textbox', { name: 'Category name' }).fill(name);
  await page.getByLabel('Parent category').selectOption({ label: parent });
  await page.getByRole('button', { name: 'Add category' }).click();
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
}

async function categoryId(page: Page, name: string) {
  const link = await page.getByRole('link', { name, exact: true }).getAttribute('href');
  if (!link) throw new Error(`Missing category link for ${name}.`);
  const id = new URL(link, page.url()).searchParams.get('category');
  if (!id) throw new Error(`Missing category ID for ${name}.`);
  return id;
}

test('an Admin can move and rename nested categories and delete empty ones', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Manage categories' }).click();
  await expect(page.getByRole('heading', { name: 'Manage categories' })).toBeVisible();

  await addCategory(page, 'Main course', 'Top level');
  await addCategory(page, 'Pasta', 'Main course');
  await addCategory(page, 'Filled pasta', 'Main course › Pasta');
  await addCategory(page, 'Side dishes', 'Top level');

  const pastaId = await categoryId(page, 'Pasta');
  const childId = await categoryId(page, 'Filled pasta');
  await page.getByRole('link', { name: 'Pasta', exact: true }).click();
  await expect(page.getByLabel('Parent category').getByRole('option', { name: /Filled pasta/ })).toHaveCount(0);

  const invalidMove = await page.request.post('/admin/categories?/update', {
    headers: { origin: new URL(page.url()).origin },
    form: { id: pastaId, name: 'Pasta', parentId: childId }
  });
  expect(invalidMove.status()).toBe(400);
  expect(await invalidMove.text()).toContain('Choose a parent outside this category and its subcategories.');

  await page.getByRole('textbox', { name: 'Category name' }).fill('Handmade pasta');
  await page.getByLabel('Parent category').selectOption({ label: 'Side dishes' });
  await page.getByRole('button', { name: 'Save category' }).click();

  const sideDishes = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Side dishes', exact: true })
  });
  await expect(sideDishes.getByRole('link', { name: 'Handmade pasta', exact: true })).toBeVisible();
  await expect(sideDishes.getByRole('link', { name: 'Filled pasta', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Delete category' }).click();
  await expect(page.getByRole('alert')).toHaveText('Move or remove the subcategories before deleting this category.');
  await expect(page.getByRole('link', { name: 'Handmade pasta', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Filled pasta', exact: true }).click();
  await page.getByRole('button', { name: 'Delete category' }).click();
  await expect(page.getByRole('link', { name: 'Filled pasta', exact: true })).toHaveCount(0);
});

test('category management is restricted to Admins', async ({ browser, request }) => {
  const userContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const page = await userContext.newPage();
    await signIn(page, request, `cook-${randomUUID()}@example.test`);
    await expect(page.getByRole('link', { name: 'Manage categories' })).toHaveCount(0);

    const response = await page.goto('/admin/categories');
    expect(response?.status()).toBe(403);
    const denied = await page.request.post('/admin/categories?/create', {
      headers: { origin: new URL(page.url()).origin },
      form: { name: 'Breakfast', parentId: '' }
    });
    expect(denied.status()).toBe(403);
    expect(await denied.text()).toContain('Only Admins can manage categories.');
  } finally {
    await userContext.close();
  }
});
