import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { addCategory } from './support/categories.ts'
import { signIn } from './support/sign-in.ts'

test.describe('native form submission', () => {
  test.use({ javaScriptEnabled: false })

  test('an author can still save a draft without JavaScript', async ({
    page,
  }) => {
    await page.goto('/recipes/drafts/new')
    const title = page.getByLabel('Recipe title')
    await title.fill('Rye crispbread')
    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect(page.getByRole('status')).toHaveText('Draft saved.')
    await expect(title).toHaveValue('Rye crispbread')
  })
})

test('a User can categorize a draft and publish it for a Visitor', async ({
  page,
  browser,
  request,
}) => {
  await addCategory(page, 'Soups')
  await addCategory(page, 'Vegetable soups', 'Soups')

  const author = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  const visitor = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const editor = await author.newPage()
    const publicPage = await visitor.newPage()
    await signIn(editor, request, `author-${randomUUID()}@example.test`)
    await editor.getByRole('link', { name: 'Recipe drafts' }).click()
    await editor.getByRole('link', { name: 'New draft' }).click()
    await expect(
      editor.getByRole('button', { name: 'Publish recipe' }),
    ).toHaveCount(0)
    await editor
      .getByRole('textbox', { name: 'Recipe title' })
      .fill('Tomato soup')
    await editor.getByRole('button', { name: 'Save draft' }).click()
    await expect(
      editor.getByRole('group', { name: 'Recipe actions' }).getByRole('status'),
    ).toHaveText('Draft saved.')

    const draftUrl = new URL(editor.url())
    const publicUrl = new URL(
      draftUrl.pathname.replace('/drafts/', '/'),
      draftUrl,
    )
    await editor
      .getByLabel('Category', { exact: true })
      .selectOption({ label: 'Soups › Vegetable soups' })
    await editor.getByRole('button', { name: 'Save draft' }).click()
    await expect(
      editor.getByLabel('Category', { exact: true }).locator('option:checked'),
    ).toHaveText('Soups › Vegetable soups')

    await page.getByRole('button', { name: 'Delete category' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Move the assigned recipes before deleting this category.',
    )

    await editor.getByRole('button', { name: 'Publish recipe' }).click()
    const error = editor
      .getByRole('region', { name: 'Ingredients', exact: true })
      .getByRole('alert')
    await expect(error).toHaveText('Add at least one ingredient.')
    await expect(error).toBeInViewport()
    expect((await publicPage.goto(publicUrl.href))?.status()).toBe(404)

    await editor
      .getByLabel('Category', { exact: true })
      .selectOption({ label: 'Soups' })
    await editor.getByRole('button', { name: 'Add ingredient' }).click()
    const stock = editor.getByRole('group', { name: 'Ingredient 1' })
    await stock.getByLabel('Name', { exact: true }).fill('Veal stock')
    await stock.getByLabel('Amount').fill('1½')
    await stock.getByLabel('Unit').selectOption('dl')
    await editor.getByRole('button', { name: 'Add ingredient' }).click()
    const salt = editor.getByRole('group', { name: 'Ingredient 2' })
    await salt.getByLabel('Name', { exact: true }).fill('Salt')
    await salt.getByLabel('Quantity type').selectOption('qualitative')
    await salt.getByLabel('Amount').fill('to taste')
    await editor.getByRole('button', { name: 'Add step' }).click()
    await editor
      .getByRole('textbox', { name: 'Step 1 instructions' })
      .fill('Heat the stock.')
    await editor.getByRole('button', { name: 'Add step' }).click()
    await editor
      .getByRole('textbox', { name: 'Step 2 instructions' })
      .fill('Add salt to taste.')

    await editor.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(editor).toHaveURL(
      new URL('/recipes/tomato-soup', draftUrl).href,
    )
    expect((await publicPage.goto(publicUrl.href))?.status()).toBe(200)
    await expect(
      publicPage.getByRole('heading', { name: 'Tomato soup' }),
    ).toBeVisible()
    await expect(publicPage.getByText('Soups', { exact: true })).toBeVisible()
    await expect(
      publicPage
        .getByRole('region', { name: 'Ingredients' })
        .getByRole('listitem'),
    ).toHaveText(['1½ dl Veal stock', 'Salt to taste'])
    const steps = publicPage.getByRole('region', { name: 'Preparation steps' })
    await expect(steps.getByRole('listitem')).toHaveText([
      'Heat the stock.',
      'Add salt to taste.',
    ])
    const first = steps.getByRole('checkbox', { name: 'Step 1' })
    const second = steps.getByRole('checkbox', { name: 'Step 2' })
    await expect(first).toHaveAccessibleDescription('Heat the stock.')
    await steps.getByText('Heat the stock.').click()
    await expect(first).toBeChecked()
    await first.press('Tab')
    await expect(second).toBeFocused()
    await publicPage.keyboard.press('Space')
    await expect(second).toBeChecked()
    await first.click()
    await expect(first).not.toBeChecked()
    await expect(second).toBeChecked()
    await publicPage.reload()
    await expect(second).not.toBeChecked()

    await editor.goto('/recipes/drafts')
    await expect(
      editor
        .getByRole('region', { name: 'Recipe drafts' })
        .getByRole('link', { name: 'Tomato soup' }),
    ).toHaveCount(0)
  } finally {
    await visitor.close()
    await author.close()
  }
})

test('publication keeps the draft private when its selected category has been deleted', async ({
  page,
  browser,
  request,
}) => {
  await addCategory(page, 'Broths')
  const author = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const editor = await author.newPage()
    await signIn(editor, request, `author-${randomUUID()}@example.test`)
    await editor.goto('/recipes/drafts/new')
    await editor
      .getByRole('textbox', { name: 'Recipe title' })
      .fill('Garlic broth')
    await editor.getByRole('button', { name: 'Add ingredient' }).click()
    const garlic = editor.getByRole('group', { name: 'Ingredient 1' })
    await garlic.getByLabel('Name', { exact: true }).fill('Garlic cloves')
    await garlic.getByLabel('Quantity type').selectOption('count')
    await garlic.getByLabel('Amount').fill('3')
    await editor.getByRole('button', { name: 'Add step' }).click()
    await editor
      .getByRole('textbox', { name: 'Step 1 instructions' })
      .fill('Simmer the garlic.')
    await editor.getByRole('button', { name: 'Save draft' }).click()
    await expect(editor.getByRole('status')).toHaveText('Draft saved.')

    await editor
      .getByLabel('Category', { exact: true })
      .selectOption({ label: 'Broths' })
    await page.getByRole('button', { name: 'Delete category' }).click()
    await expect(
      page.getByRole('link', { name: 'Broths', exact: true }),
    ).toHaveCount(0)

    const beforeValidation = await documentStart(editor)
    await editor.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(editor.getByRole('alert')).toHaveText(
      'Choose an existing category from the list.',
    )
    expect(await documentStart(editor)).toBe(beforeValidation)
    await expect(
      editor.getByRole('option', { name: 'Broths', exact: true }),
    ).toHaveCount(0)
    await expect(
      editor.getByRole('textbox', { name: 'Step 1 instructions' }),
    ).toHaveValue('Simmer the garlic.')
    await expect(editor.getByLabel('Category', { exact: true })).toHaveValue('')
    const publicPath = new URL(editor.url()).pathname.replace('/drafts/', '/')
    expect((await editor.request.get(publicPath)).status()).toBe(404)
  } finally {
    await author.close()
  }
})
