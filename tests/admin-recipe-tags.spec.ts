import { randomUUID } from 'node:crypto'
import { expect, test, type Route } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import { addRecipeTag, saveRecipeDraft } from './support/recipes.ts'
import { signIn } from './support/sign-in.ts'
import {
  bounds,
  chooseTheme,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
} from './support/layout.ts'

test('assigned tags stay in place while typing a new tag', async ({ page }) => {
  await page.goto('/recipes/drafts/new')
  await addRecipeTag(page, 'Dessert')
  const field = page.getByLabel('Tag name')
  const assigned = page.getByRole('list', { name: 'Assigned tags' })
  const offset = async () =>
    (await bounds(assigned)).y - (await bounds(field)).y
  const position = await offset()
  await field.fill('Pea')
  await expect(page.getByRole('button', { name: 'Add “Pea”' })).toBeEnabled()
  expect(await offset()).toBe(position)

  const pending = Promise.withResolvers<Route>()
  await page.route(
    '**/recipe-tags/suggestions?*',
    (route) => pending.resolve(route),
    { times: 1 },
  )
  await field.press('r')
  const lookup = await pending.promise
  const add = page.getByRole('button', { name: 'Add “Pear”' })
  await expect(add).toBeVisible()
  await expect(add).toBeDisabled()
  expect(await offset()).toBe(position)

  await lookup.fulfill({ json: [{ key: 'pears', name: 'Pears' }] })
  await expect(page.getByRole('button', { name: 'Use Pears' })).toBeVisible()
  await expect(add).toBeEnabled()
  expect(await offset()).toBe(position)

  await resize(page, phoneWidth)
  const phonePosition = await offset()
  const longName = 'A rather long tag to check button wrapping on phones'
  await field.fill(longName)
  await expect(
    page.getByRole('button', { name: `Add “${longName}”` }),
  ).toBeEnabled()
  expect(await offset()).toBe(phonePosition)
  await expectPageFits(page)
})

test('recipe tags reuse published spelling, keep draft names private, and combine with browse filters', async ({
  page,
  browser,
  request,
}) => {
  const author = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  const visitor = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const other = await author.newPage()
    const publicPage = await visitor.newPage()
    await signIn(other, request, `tag-author-${randomUUID()}@example.test`)
    await addCategory(page, 'Café recipes')
    await addCategory(page, 'Baked pears', 'Café recipes')
    await addCategory(page, 'Cold pears')

    await saveRecipeDraft(other, 'Café pear tart', 'Café recipes › Baked pears')
    await addRecipeTag(other, 'cafe dinner')
    await other.getByRole('button', { name: 'Save draft' }).click()
    await expect(other.getByRole('status')).toHaveText('Draft saved.')
    const assigned = other.getByRole('button', {
      name: 'Remove cafe dinner',
      exact: true,
    })
    await expect(assigned).toHaveText('cafe dinner')
    await expectTapTarget(assigned)

    await saveRecipeDraft(page, 'Café pear cake', 'Cold pears')
    await page.getByLabel('Tag name').fill('Café Dinner')
    const addCafeTag = page.getByRole('button', {
      name: 'Add “Café Dinner”',
      exact: true,
    })
    await expect(addCafeTag).toBeVisible()
    await expect(
      page.getByRole('list', { name: 'Suggested tags' }),
    ).toHaveCount(0)
    await addCafeTag.click()
    await addRecipeTag(page, 'Gluten free')
    await addRecipeTag(page, 'STRAẞE')
    await page.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(
      page.getByRole('link', { name: 'Café Dinner', exact: true }),
    ).toBeVisible()
    const cakeUrl = page.url()

    await assigned.click()
    await expect(other.getByLabel('Tag name')).toBeFocused()
    await expect(other.getByText('Draft saved.')).toHaveCount(0)
    await other.getByLabel('Tag name').fill(' CAFE   DINNER ')
    await other
      .getByRole('button', { name: 'Use Café Dinner', exact: true })
      .click()
    await other.getByLabel('Tag name').fill('glutten free')
    await expect(
      other.getByRole('button', { name: 'Use Gluten free', exact: true }),
    ).toBeVisible()
    await other
      .getByRole('button', { name: 'Add “glutten free”', exact: true })
      .click()
    await other.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(
      other.getByRole('link', { name: 'glutten free', exact: true }),
    ).toBeVisible()
    const tartUrl = other.url()

    await publicPage.goto(tartUrl)
    await publicPage
      .getByRole('link', { name: 'Café Dinner', exact: true })
      .click()
    const results = publicPage.getByRole('region', {
      name: 'Published recipes',
    })
    await expect(results.getByRole('link')).toHaveText([
      'Café pear cake',
      'Café pear tart',
    ])
    await resize(publicPage, phoneWidth)
    const categories = publicPage.getByText('Categories', { exact: true })
    await expectTapTarget(categories)
    await categories.press('Enter')
    await publicPage
      .getByRole('link', { name: 'Baked pears', exact: true })
      .click()
    await expect(results.getByRole('link')).toHaveText(['Café pear tart'])
    await publicPage
      .getByRole('searchbox', { name: 'Search by title' })
      .fill('cake')
    await publicPage
      .getByRole('button', { name: 'Search', exact: true })
      .click()
    await expect(
      results.getByText('No published recipes match your filters.'),
    ).toBeVisible()
    await categories.press('Space')
    await expect(
      publicPage.getByRole('navigation', { name: 'Recipe categories' }),
    ).toBeHidden()
    const filters = publicPage.getByRole('list', { name: 'Active filters' })
    async function expectActiveFilters() {
      await expect(
        filters.getByText('Category Café recipes › Baked pears', {
          exact: true,
        }),
      ).toBeVisible()
      await expect(
        filters.getByText('Tag Café Dinner', { exact: true }),
      ).toBeVisible()
      await expect(publicPage.getByRole('searchbox')).toHaveValue('cake')
    }
    await expectActiveFilters()
    await chooseTheme(publicPage, 'Dark')
    await expectActiveFilters()
    await expect(
      results.getByText('No published recipes match your filters.'),
    ).toBeVisible()
    await expectPageFits(publicPage)
    await categories.click()
    await publicPage
      .getByRole('link', { name: 'All categories', exact: true })
      .click()
    await expect(results.getByRole('link')).toHaveText(['Café pear cake'])

    await other.getByRole('link', { name: 'Edit recipe' }).click()
    await other
      .getByRole('button', { name: 'Remove Café Dinner', exact: true })
      .click()
    await other.getByRole('button', { name: 'Save changes' }).click()
    await expect(
      other.getByRole('link', { name: 'Café Dinner', exact: true }),
    ).toHaveCount(0)
    await publicPage.goto(cakeUrl)
    await publicPage.getByRole('link', { name: 'STRAẞE', exact: true }).click()
    await expect(results.getByRole('link')).toHaveText(['Café pear cake'])
    await publicPage
      .getByRole('link', { name: 'Café pear cake', exact: true })
      .click()
    await publicPage
      .getByRole('link', { name: 'Café Dinner', exact: true })
      .click()
    await expect(results.getByRole('link')).toHaveText(['Café pear cake'])

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page.getByRole('button', { name: 'Unpublish recipe' }).click()
    await expect(page.getByRole('status')).toHaveText('Recipe unpublished.')
    await publicPage.reload()
    await expect(
      results.getByText('No published recipes match your filters.'),
    ).toBeVisible()
    await other.getByRole('link', { name: 'Edit recipe' }).click()
    await addRecipeTag(other, 'CAFE DINNER')
    await other.getByRole('button', { name: 'Save changes' }).click()
    await expect(
      other.getByRole('link', { name: 'Café Dinner', exact: true }),
    ).toBeVisible()
  } finally {
    await author.close()
    await visitor.close()
  }
})
