import { expect, test } from '@playwright/test'
import { adminStorageState } from './support/admin-state.ts'
import {
  legacyRecipe,
  neverPublishedStew,
  unpublishedBarley,
  unpublishedBroth,
} from './support/legacy-recipe.ts'
import { landingPageHero, promoteRecipe } from './support/recipes.ts'

test('the upgrade preserves a published recipe UUID link and its ingredient order', async ({
  page,
}) => {
  const response = await page.goto(`/recipes/${legacyRecipe.id}`)
  expect(response?.status()).toBe(200)
  await expect(page).toHaveURL(/\/recipes\/archived-artsoppa$/)
  await expect(
    page.getByRole('heading', { name: legacyRecipe.title }),
  ).toBeVisible()
  const ingredients = page.getByRole('region', {
    name: 'Ingredients',
    exact: true,
  })
  await expect(ingredients.getByRole('heading')).toHaveText(['Ingredients'])
  await expect(ingredients.getByRole('listitem')).toHaveText([
    '4 dl Peas',
    'Salt to taste',
  ])
})

test('Latest preserves publication order across the upgrade, edits and republication', async ({
  page,
  browser,
}) => {
  const admin = await browser.newPage({ storageState: adminStorageState })
  const latest = page.getByRole('region', { name: 'Latest recipes' })
  const hero = landingPageHero(page)
  const more = page.getByRole('region', { name: 'More featured recipes' })
  try {
    await page.goto('/')
    await expect(latest.getByRole('link')).toHaveText([legacyRecipe.title])
    await expect(latest.getByText('Archived recipes')).toBeVisible()
    await expect(hero).toHaveCount(0)
    await expect(more).toHaveCount(0)
    await latest.getByRole('link').click()
    await expect(page).toHaveURL('/recipes/archived-artsoppa')

    await admin.goto(page.url())
    await expect(admin.getByLabel('Promotion priority')).toHaveValue('1')
    await promoteRecipe(admin)
    await page.getByRole('link', { name: 'Disher', exact: true }).click()
    await expect(
      hero.getByRole('heading', { name: legacyRecipe.title }),
    ).toBeVisible()
    await expect(hero.getByRole('link')).toHaveCount(1)
    await expect(hero.getByText('No ratings yet')).toBeVisible()
    await expect(hero.getByText('Archived recipes')).toBeVisible()
    await expect(more).toHaveCount(0)
    await expect(latest).toHaveCount(0)

    await admin.getByRole('link', { name: 'Edit recipe' }).click()
    await admin.getByRole('button', { name: 'Unpublish recipe' }).click()
    await expect(admin.getByRole('status')).toHaveText('Recipe unpublished.')
    await page.goto('/')
    await expect(page.getByText('No published recipes yet.')).toBeVisible()
    await expect(hero).toHaveCount(0)
    await expect(latest).toHaveCount(0)

    for (const recipe of [
      neverPublishedStew,
      legacyRecipe,
      unpublishedBarley,
      unpublishedBroth,
    ]) {
      await admin.goto(`/recipes/drafts/${recipe.id}`)
      await admin.getByRole('button', { name: 'Publish recipe' }).click()
      await expect(
        admin.getByRole('heading', { name: recipe.title }),
      ).toBeVisible()
    }
    await admin.goto(`/recipes/${unpublishedBroth.id}/edit`)
    await admin.getByLabel('Description').fill('Revised broth.')
    await admin.getByRole('button', { name: 'Save changes' }).click()
    await expect(admin.getByText('Revised broth.')).toBeVisible()
    await page.reload()
    await expect(hero).toHaveCount(0)
    const expectedOrder = [
      neverPublishedStew.title,
      legacyRecipe.title,
      unpublishedBarley.title,
      unpublishedBroth.title,
    ]
    await expect(latest.getByRole('link')).toHaveText(expectedOrder)

    await promoteRecipe(admin)
    await page.reload()
    await expect(
      hero.getByRole('heading', { name: unpublishedBroth.title }),
    ).toBeVisible()
    await expect(hero.getByText('Revised broth.')).toBeVisible()
    await expect(more).toHaveCount(0)

    // Both recipes have the same first publication date from the upgrade.
    const brothPath = new URL(admin.url()).pathname
    await admin.goto(`/recipes/${unpublishedBarley.id}`)
    await promoteRecipe(admin)
    const barleyPath = new URL(admin.url()).pathname
    await page.reload()
    await expect(hero.getByRole('heading')).toHaveText(unpublishedBarley.title)
    await expect(more.getByRole('link')).toHaveText([unpublishedBroth.title])

    // With identical titles, the broth's lower recipe ID wins.
    async function renameBarley(title: string) {
      await admin.getByRole('link', { name: 'Edit recipe' }).click()
      await admin.getByRole('textbox', { name: 'Recipe title' }).fill(title)
      await admin.getByRole('button', { name: 'Save changes' }).click()
      await expect(admin.getByRole('heading', { name: title })).toBeVisible()
    }
    await renameBarley(unpublishedBroth.title)
    await page.reload()
    await expect(hero.getByRole('link')).toHaveAttribute('href', brothPath)
    await expect(more.getByRole('link')).toHaveAttribute('href', barleyPath)
    await renameBarley(unpublishedBarley.title)
    await admin.getByRole('button', { name: 'Remove promotion' }).click()
    await expect(
      admin.getByRole('button', { name: 'Promote recipe' }),
    ).toBeVisible()
    await page.reload()
    await expect(hero.getByRole('heading')).toHaveText(unpublishedBroth.title)
    await expect(more).toHaveCount(0)
    await admin.goto(`/recipes/${unpublishedBroth.id}`)
    await admin.getByRole('button', { name: 'Remove promotion' }).click()
    await expect(
      admin.getByRole('button', { name: 'Promote recipe' }),
    ).toBeVisible()
    await page.reload()
    await expect(hero).toHaveCount(0)
    await expect(latest.getByRole('link')).toHaveText(expectedOrder)
  } finally {
    await admin.close()
  }
})
