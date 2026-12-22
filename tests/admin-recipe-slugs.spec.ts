import { expect, test } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import { publishRecipe, saveRecipeDraft } from './support/recipes.ts'

test('public slugs keep UUID links and previous names tied to the same recipe', async ({
  page,
  browser,
}) => {
  const category = 'Slug recipes'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Ärtsoppa', category)
  const uuidPath = new URL(page.url()).pathname.replace('/drafts/', '/')
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(page).toHaveURL(/\/recipes\/artsoppa$/)

  const visitor = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const publicPage = await visitor.newPage()
    await publicPage.goto(uuidPath)
    await expect(publicPage).toHaveURL(/\/recipes\/artsoppa$/)
    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page
      .getByRole('textbox', { name: 'Recipe title' })
      .fill('Swedish pea soup')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page).toHaveURL(/\/recipes\/artsoppa$/)

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page
      .getByRole('textbox', { name: 'Recipe slug' })
      .fill('swedish-pea-soup')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page).toHaveURL(/\/recipes\/swedish-pea-soup$/)
    for (const path of [uuidPath, '/recipes/artsoppa']) {
      const redirect = await publicPage.request.get(path, { maxRedirects: 0 })
      expect(redirect.headers().location).toBe('/recipes/swedish-pea-soup')
    }

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page.getByRole('button', { name: 'Unpublish recipe' }).click()
    await expect(page.getByRole('status')).toHaveText('Recipe unpublished.')
    for (const path of [
      uuidPath,
      '/recipes/artsoppa',
      '/recipes/swedish-pea-soup',
    ]) {
      expect((await publicPage.goto(path))?.status()).toBe(404)
    }
    await page.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(page).toHaveURL(/\/recipes\/swedish-pea-soup$/)
    await publicPage.goto('/recipes/artsoppa')
    await expect(publicPage).toHaveURL(/\/recipes\/swedish-pea-soup$/)

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page.getByRole('button', { name: 'Unpublish recipe' }).click()
    await page.getByText('Delete draft', { exact: true }).click()
    await page.getByRole('button', { name: 'Delete draft permanently' }).click()
    await expect(page.getByRole('status')).toHaveText('Draft deleted.')
    await publishRecipe(page, 'Ärtsoppa', category)
    await expect(page).toHaveURL(/\/recipes\/artsoppa-2$/)
    expect((await publicPage.goto('/recipes/artsoppa'))?.status()).toBe(404)

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page
      .getByRole('textbox', { name: 'Recipe slug' })
      .fill('swedish-pea-soup')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'This recipe slug is already reserved. Choose another slug.',
    )
  } finally {
    await visitor.close()
  }
})

test('draft suggestions follow titles until a custom slug is published', async ({
  page,
}) => {
  const category = 'Draft slug recipes'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Pear syrup', category)
  const slug = page.getByRole('textbox', { name: 'Recipe slug' })
  await expect(slug).toHaveAttribute('placeholder', 'pear-syrup')
  await page.getByRole('textbox', { name: 'Recipe title' }).fill('Päron syrup')
  await expect(slug).toHaveAttribute('placeholder', 'paron-syrup')
  await slug.fill('my-pear-syrup')
  await page
    .getByRole('textbox', { name: 'Recipe title' })
    .fill('Spiced pear syrup')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  await expect(slug).toHaveValue('my-pear-syrup')
  expect((await page.request.get('/recipes/my-pear-syrup')).status()).toBe(404)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(page).toHaveURL(/\/recipes\/my-pear-syrup$/)
})
