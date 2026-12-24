import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { addCategory } from './support/categories.ts'
import { signIn } from './support/sign-in.ts'

async function categoryId(page: Page, name: string) {
  const link = await page
    .getByRole('link', { name, exact: true })
    .getAttribute('href')
  if (!link) throw new Error(`Missing category link for ${name}.`)
  const id = new URL(link, page.url()).searchParams.get('category')
  if (!id) throw new Error(`Missing category ID for ${name}.`)
  return id
}

async function editCategory(page: Page, name: string) {
  await page.getByRole('link', { name, exact: true }).click()
  await expect(
    page.getByRole('textbox', { name: 'Category name' }),
  ).toHaveValue(name)
}

test('an Admin can move and rename nested categories and delete empty ones', async ({
  page,
}) => {
  await page.goto('/profile')
  await page.getByRole('link', { name: 'Manage categories' }).click()
  await expect(
    page.getByRole('heading', { name: 'Manage categories' }),
  ).toBeVisible()

  await addCategory(page, 'Main course', 'Top level')
  await addCategory(page, 'Pasta', 'Main course')
  await addCategory(page, 'Filled pasta', 'Main course › Pasta')
  await addCategory(page, 'Side dishes', 'Top level')

  await editCategory(page, 'Pasta')
  const editingStart = await documentStart(page)
  await expect(
    page
      .getByLabel('Parent category')
      .getByRole('option', { name: /Filled pasta/ }),
  ).toHaveCount(0)

  const originalParent = await page.getByLabel('Parent category').inputValue()
  const staleEdit = {
    id: await categoryId(page, 'Pasta'),
    expectedName: 'Pasta',
    expectedParentId: originalParent,
    name: 'Stale rename',
    parentId: originalParent,
  }

  await page
    .getByRole('textbox', { name: 'Category name' })
    .fill('Handmade pasta')
  await page
    .getByLabel('Parent category')
    .selectOption({ label: 'Side dishes' })
  await page.getByRole('button', { name: 'Save category' }).click()
  await expect(page.getByRole('status')).toHaveText('Category saved.')
  expect(await documentStart(page)).toBe(editingStart)

  const rejectedEdit = await page.request.post('/admin/categories?/update', {
    headers: { origin: new URL(page.url()).origin },
    form: staleEdit,
  })
  expect(rejectedEdit.status()).toBe(409)
  expect(await rejectedEdit.text()).toContain(
    'This category changed. Review the current values before trying again.',
  )
  await page.reload()
  const deleteStart = await documentStart(page)

  const sideDishes = page.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Side dishes', exact: true }),
  })
  await expect(
    sideDishes.getByRole('link', { name: 'Handmade pasta', exact: true }),
  ).toBeVisible()
  await expect(
    sideDishes.getByRole('link', { name: 'Filled pasta', exact: true }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Delete category' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'Move or remove the subcategories before deleting this category.',
  )
  await expect(
    page.getByRole('link', { name: 'Handmade pasta', exact: true }),
  ).toBeVisible()

  await editCategory(page, 'Filled pasta')
  await page.getByRole('button', { name: 'Delete category' }).click()
  await expect(
    page.getByRole('link', { name: 'Filled pasta', exact: true }),
  ).toHaveCount(0)
  expect(await documentStart(page)).toBe(deleteStart)
})

test('category management is restricted to Admins', async ({
  page,
  browser,
  request,
}) => {
  await addCategory(page, 'Sauces', 'Top level')
  const protectedCategory = await categoryId(page, 'Sauces')
  const email = `cook-${randomUUID()}@example.test`
  const userContext = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const cookPage = await userContext.newPage()
    await signIn(cookPage, request, email)
    await expect(
      cookPage.getByRole('link', { name: 'Manage categories' }),
    ).toHaveCount(0)

    const response = await cookPage.goto('/admin/categories')
    expect(response?.status()).toBe(403)
    const denied = await cookPage.request.post('/admin/categories?/create', {
      headers: { origin: new URL(cookPage.url()).origin },
      form: { name: 'Breakfast', parentId: '' },
    })
    expect(denied.status()).toBe(403)
    expect(await denied.text()).toContain('Only Admins can manage categories.')

    await page.goto('/admin/accounts')
    await page.getByRole('textbox', { name: 'Account email' }).fill(email)
    await page.getByRole('button', { name: 'Find account' }).click()
    await page.getByLabel('Role', { exact: true }).selectOption('editor')
    await page.getByRole('button', { name: 'Assign role' }).click()
    await expect(page.getByRole('status')).toContainText('Editor')

    await cookPage.goto('/profile')
    await expect(
      cookPage.getByText('Role Editor', { exact: true }),
    ).toBeVisible()
    expect((await cookPage.goto('/admin/categories'))?.status()).toBe(403)

    for (const action of ['update', 'delete']) {
      const denied = await cookPage.request.post(
        `/admin/categories?/${action}`,
        {
          headers: { origin: new URL(cookPage.url()).origin },
          form: {
            id: protectedCategory,
            name: 'Gravies',
            parentId: '',
            expectedName: 'Sauces',
            expectedParentId: '',
          },
        },
      )
      expect(denied.status()).toBe(403)
      expect(await denied.text()).toContain(
        'Only Admins can manage categories.',
      )
    }

    await page.goto('/admin/categories')
    await expect(
      page.getByRole('link', { name: 'Sauces', exact: true }),
    ).toBeVisible()
  } finally {
    await userContext.close()
  }
})
