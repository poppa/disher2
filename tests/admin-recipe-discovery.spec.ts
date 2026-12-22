import { expect, test as base, type Page } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import { publishRecipe, saveRecipeDraft } from './support/recipes.ts'

const test = base.extend<{ publicPage: Page }>({
  publicPage: async ({ browser }, use) => {
    const visitor = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    })
    try {
      await use(await visitor.newPage())
    } finally {
      await visitor.close()
    }
  },
})

test('a Visitor can browse published recipes and follow their public links', async ({
  page,
  publicPage,
}) => {
  await addCategory(page, 'Discovery starters')
  const publicUrl = await publishRecipe(
    page,
    'Roasted pear starter',
    'Discovery starters',
  )
  await saveRecipeDraft(page, 'Private pear starter', 'Discovery starters')

  await publicPage.goto('/')
  const browse = publicPage.getByRole('link', { name: 'Browse recipes' })
  await expect(browse).toBeVisible()
  await browse.click()
  const results = publicPage.getByRole('region', { name: 'Published recipes' })
  await expect(results).toBeVisible()
  await expect(
    results.getByRole('link', { name: 'Private pear starter' }),
  ).toHaveCount(0)
  await results.getByRole('link', { name: 'Roasted pear starter' }).click()
  await expect(publicPage).toHaveURL(publicUrl)
  await expect(
    publicPage.getByRole('heading', { name: 'Roasted pear starter' }),
  ).toBeVisible()
})

test('a Visitor can search published titles with case-insensitive partial text', async ({
  page,
  publicPage,
}) => {
  await addCategory(page, 'Discovery breads')
  const publicUrl = await publishRecipe(
    page,
    '100% Rye Bread',
    'Discovery breads',
  )
  await publishRecipe(page, '1000 Rye Bread', 'Discovery breads')
  await publishRecipe(page, 'ΜΟΥΣΑΚΆΣ', 'Discovery breads')
  await saveRecipeDraft(page, '100% Rye Bread draft', 'Discovery breads')

  await publicPage.goto('/recipes')
  const search = publicPage.getByRole('searchbox', { name: 'Search by title' })
  await expect(search).toBeVisible()
  await search.fill(' 100% rYe ')
  await publicPage.getByRole('button', { name: 'Search', exact: true }).click()
  const results = publicPage.getByRole('region', { name: 'Published recipes' })
  await expect(results.getByRole('link')).toHaveText(['100% Rye Bread'])
  await publicPage.reload()
  await expect(search).toHaveValue('100% rYe')
  await expect(results.getByRole('link')).toHaveText(['100% Rye Bread'])
  await results.getByRole('link', { name: '100% Rye Bread' }).click()
  await expect(publicPage).toHaveURL(publicUrl)

  await publicPage.goto('/recipes')
  await search.fill('μουσακάς')
  await publicPage.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(results.getByRole('link')).toHaveText(['ΜΟΥΣΑΚΆΣ'])
})

test('a Visitor can browse a category and its descendants without seeing drafts', async ({
  page,
  publicPage,
}) => {
  await addCategory(page, 'Discovery dinners')
  await addCategory(page, 'Discovery pasta', 'Discovery dinners')
  await addCategory(page, 'Baked pasta', 'Discovery dinners › Discovery pasta')
  await addCategory(page, 'Discovery lunches')

  const supperUrl = await publishRecipe(
    page,
    'Skillet supper',
    'Discovery dinners',
  )
  const pastaUrl = await publishRecipe(
    page,
    'Tomato pasta bake',
    'Discovery dinners › Discovery pasta › Baked pasta',
  )
  await publishRecipe(page, 'Lemon pasta salad', 'Discovery lunches')
  await saveRecipeDraft(
    page,
    'Private pasta bake',
    'Discovery dinners › Discovery pasta › Baked pasta',
  )

  await publicPage.goto('/recipes')
  const categories = publicPage.getByRole('navigation', {
    name: 'Recipe categories',
  })
  await expect(categories).toBeHidden()
  await publicPage.getByText('Categories', { exact: true }).click()
  await expect(categories).toBeVisible()
  const results = publicPage.getByRole('region', { name: 'Published recipes' })
  const titles = results.getByRole('link')
  const dinners = categories.getByRole('link', { name: 'Discovery dinners' })
  const bakedPasta = categories.getByRole('link', { name: 'Baked pasta' })

  await dinners.click()
  await expect(titles).toHaveText(['Skillet supper', 'Tomato pasta bake'])
  await categories.getByRole('link', { name: 'Discovery pasta' }).click()
  await expect(titles).toHaveText(['Tomato pasta bake'])
  await bakedPasta.click()
  await expect(bakedPasta).toHaveAttribute('aria-current', 'page')
  await expect(titles).toHaveText(['Tomato pasta bake'])

  await dinners.hover()
  await page.goto(supperUrl)
  await page.getByRole('link', { name: 'Edit recipe' }).click()
  await page.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(page.getByRole('status')).toHaveText('Recipe unpublished.')
  await dinners.click()
  await expect(dinners).toHaveAttribute('aria-current', 'page')
  await expect(titles).toHaveText(['Tomato pasta bake'])

  await publicPage
    .getByRole('searchbox', { name: 'Search by title' })
    .fill('Pasta')
  await publicPage.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(
    publicPage.getByRole('link', { name: 'Clear search' }),
  ).toBeVisible()
  await expect(titles).toHaveText(['Tomato pasta bake'])
  await results.getByRole('link', { name: 'Tomato pasta bake' }).click()
  await expect(publicPage).toHaveURL(pastaUrl)
})
