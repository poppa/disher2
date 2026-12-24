import { randomUUID } from 'node:crypto'
import { expect, test, type Route } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { signIn } from './support/sign-in.ts'
import { openRecipeGallery, returnToRecipeEditor } from './support/recipes.ts'

test('a recipe owner can save and resume a private draft', async ({
  page,
  browser,
  request,
}) => {
  await signIn(page, request, `author-${randomUUID()}@example.test`)
  const draftsLink = page.getByRole('link', { name: 'Recipe drafts' })
  await expect(draftsLink).toBeVisible()
  await draftsLink.click()
  await page.getByRole('link', { name: 'New draft' }).click()
  const draftStart = await documentStart(page)

  await page
    .getByRole('textbox', { name: 'Recipe title' })
    .fill('Weekend pasta')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  const draftUrl = page.url()

  expect(await documentStart(page)).toBe(draftStart)
  await page.getByRole('link', { name: 'Back to drafts' }).click()
  await page.getByRole('link', { name: 'Weekend pasta' }).click()
  await expect(page.getByRole('textbox', { name: 'Recipe title' })).toHaveValue(
    'Weekend pasta',
  )
  await page
    .getByRole('textbox', { name: 'Description' })
    .fill('A quick supper.')
  await page.getByRole('textbox', { name: 'Yield' }).fill('4 servings')
  await page.getByLabel('Prep time (minutes)').fill('10')
  await page.getByLabel('Cook time (minutes)').fill('25')

  await page.getByRole('button', { name: 'Add ingredient' }).click()
  const salt = page.getByRole('group', { name: 'Ingredient 1' })
  await salt.getByLabel('Name', { exact: true }).fill('Salt')
  await salt.getByLabel('Amount').fill('½')
  await salt.getByLabel('Unit').selectOption('tsp')

  await page.getByRole('button', { name: 'Add ingredient' }).click()
  const eggs = page.getByRole('group', { name: 'Ingredient 2' })
  await eggs.getByLabel('Name', { exact: true }).fill('Eggs')
  await eggs.getByLabel('Quantity type').selectOption('count')
  await eggs.getByLabel('Amount').fill('2')

  await page.getByRole('button', { name: 'Add ingredient' }).click()
  const pepper = page.getByRole('group', { name: 'Ingredient 3' })
  await pepper.getByLabel('Name', { exact: true }).fill('Pepper')
  await pepper.getByLabel('Quantity type').selectOption('qualitative')
  await pepper.getByLabel('Amount').fill('to taste')

  await page.getByRole('button', { name: 'Add step' }).click()
  await page
    .getByRole('textbox', { name: 'Step 1 instructions' })
    .fill('Add salt to the water.')
  await page.getByRole('button', { name: 'Add step' }).click()
  await page
    .getByRole('textbox', { name: 'Step 2 instructions' })
    .fill('Fill the pot.')
  await page
    .getByRole('group', { name: 'Step 2', exact: true })
    .getByRole('button', { name: 'Move step up' })
    .click()
  await expect(page.getByLabel('Step 1 instructions')).toBeFocused()
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  await expect(page.getByLabel('Step 1 instructions')).toBeInViewport()
  expect(await documentStart(page)).toBe(draftStart)

  await page.getByRole('link', { name: 'Back to drafts' }).click()
  await page.getByRole('link', { name: 'Weekend pasta' }).click()
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue(
    'A quick supper.',
  )
  await expect(page.getByRole('textbox', { name: 'Yield' })).toHaveValue(
    '4 servings',
  )
  await expect(page.getByLabel('Prep time (minutes)')).toHaveValue('10')
  await expect(page.getByLabel('Cook time (minutes)')).toHaveValue('25')
  await expect(salt.getByLabel('Name', { exact: true })).toHaveValue('Salt')
  await expect(salt.getByLabel('Amount')).toHaveValue('½')
  await expect(salt.getByLabel('Unit')).toHaveValue('tsp')
  await expect(eggs.getByLabel('Quantity type')).toHaveValue('count')
  await expect(eggs.getByLabel('Amount')).toHaveValue('2')
  await expect(pepper.getByLabel('Quantity type')).toHaveValue('qualitative')
  await expect(pepper.getByLabel('Amount')).toHaveValue('to taste')
  await expect(
    page.getByRole('textbox', { name: 'Step 1 instructions' }),
  ).toHaveValue('Fill the pot.')
  await expect(
    page.getByRole('textbox', { name: 'Step 2 instructions' }),
  ).toHaveValue('Add salt to the water.')

  const siteOrigin = new URL(draftUrl).origin
  const currentRevision = await page
    .locator('input[name=revision]')
    .inputValue()

  const visitor = await browser.newContext()
  try {
    const visitorPage = await visitor.newPage()
    expect((await visitorPage.goto(draftUrl))?.status()).toBe(403)
    const visitorEdit = await visitorPage.request.post(draftUrl, {
      headers: { origin: siteOrigin },
      form: { revision: currentRevision, title: 'Visitor edit' },
    })
    expect(visitorEdit.status()).toBe(403)

    await signIn(visitorPage, request, `other-${randomUUID()}@example.test`)
    await visitorPage.getByRole('link', { name: 'Recipe drafts' }).click()
    await expect(
      visitorPage.getByRole('link', { name: 'Weekend pasta' }),
    ).toHaveCount(0)
    expect((await visitorPage.goto(draftUrl))?.status()).toBe(404)
    const otherEdit = await visitorPage.request.post(draftUrl, {
      headers: { origin: siteOrigin },
      form: { revision: currentRevision, title: 'Another User edit' },
    })
    expect(otherEdit.status()).toBe(404)
  } finally {
    await visitor.close()
  }

  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Recipe title' })).toHaveValue(
    'Weekend pasta',
  )
  await expect(
    page.getByRole('textbox', { name: 'Step 1 instructions' }),
  ).toHaveValue('Fill the pot.')
})

test('a second click while saving creates only one draft', async ({
  page,
  request,
}) => {
  await signIn(page, request, `author-${randomUUID()}@example.test`)
  await page.goto('/recipes/drafts/new')
  await page.getByLabel('Recipe title').fill('Lemon marmalade')

  const pending = Promise.withResolvers<Route>()
  await page.route('**/recipes/drafts/new', (route) => pending.resolve(route), {
    times: 1,
  })
  const save = page.getByRole('button', { name: 'Save draft' })
  await save.click()
  const submission = await pending.promise
  await save.click()
  await submission.continue()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  await page.getByRole('link', { name: 'Back to drafts' }).click()
  await expect(page.getByRole('link', { name: 'Lemon marmalade' })).toHaveCount(
    1,
  )
})

test('a stale draft editor preserves the latest save and offers a reload', async ({
  page,
  browser,
  request,
}) => {
  await signIn(page, request, `author-${randomUUID()}@example.test`)
  await page.goto('/recipes/drafts/new')
  await page.getByRole('textbox', { name: 'Recipe title' }).fill('Soup')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')

  const olderContext = await browser.newContext({
    storageState: await page.context().storageState(),
  })
  try {
    const olderPage = await olderContext.newPage()
    await olderPage.goto(page.url())
    await olderPage
      .getByRole('textbox', { name: 'Recipe title' })
      .fill('Older edit')

    await page
      .getByRole('textbox', { name: 'Recipe title' })
      .fill('Tomato soup')
    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect(page.getByRole('status')).toHaveText('Draft saved.')

    await olderPage.getByRole('button', { name: 'Save draft' }).click()
    await expect(olderPage.getByRole('alert')).toBeInViewport()
    await expect(olderPage.getByRole('alert')).toBeFocused()
    await expect(olderPage.getByRole('alert')).toHaveText(
      'This draft has changed. Load the latest draft to continue editing.',
    )
    await expect(
      olderPage.getByRole('textbox', { name: 'Recipe title' }),
    ).toHaveValue('Older edit')
    await expect(
      olderPage.getByRole('button', { name: 'Save draft' }),
    ).toBeDisabled()
    await olderPage.getByRole('link', { name: 'Load latest draft' }).click()
    await expect(
      olderPage.getByRole('textbox', { name: 'Recipe title' }),
    ).toHaveValue('Tomato soup')
  } finally {
    await olderContext.close()
  }
})

test('a gallery visit after a validation error cannot restore edits over a newer draft', async ({
  page,
  request,
}) => {
  await signIn(page, request, `author-${randomUUID()}@example.test`)
  await page.goto('/recipes/drafts/new')
  const title = page.getByLabel('Recipe title')
  await title.fill('Initial draft')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  const other = await page.context().newPage()
  await other.goto(page.url())
  await other.getByLabel('Recipe title').fill('Newer draft')
  await other.getByRole('button', { name: 'Save draft' }).click()
  await expect(other.getByRole('status')).toHaveText('Draft saved.')
  await title.fill('Older edit')
  await page.getByRole('button', { name: 'Add ingredient' }).click()
  await page.getByLabel('Amount').fill('0')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('alert')).toContainText('positive amount')
  await openRecipeGallery(page)
  await returnToRecipeEditor(page)
  await expect(title).toHaveValue('Newer draft')
  await expect(page.getByLabel('Amount')).toHaveCount(0)
})
