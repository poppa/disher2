import { expect, test } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import {
  bounds,
  chooseTheme,
  contentBounds,
  coverRatio,
  desktopWidth,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
} from './support/layout.ts'
import {
  openRecipeGallery,
  returnToRecipeEditor,
  saveRecipeDraft,
  uploadRecipeImage,
} from './support/recipes.ts'

test('editing and Admin forms use the full profile width and stack on phones without losing long content', async ({
  page,
}) => {
  const longWord = 'Lingonberry'.repeat(6)
  const category = `Seasonal ${longWord}`
  const title = `Fresh ${longWord}`
  await resize(page, desktopWidth)
  await page.goto('/profile')
  const { x, width } = await bounds(page.getByRole('main'))
  const desktopPanel = { x, width }
  const phonePanel = { x: 0, width: phoneWidth }
  const account = page.getByRole('region', { name: 'Your account' })
  expect(await bounds(account)).toMatchObject(desktopPanel)
  await resize(page, phoneWidth)
  expect(await bounds(account)).toMatchObject(phonePanel)
  await resize(page, desktopWidth)
  await addCategory(page, category)
  const categoryPanel = page.getByRole('region', { name: 'Manage categories' })
  expect(await bounds(categoryPanel)).toMatchObject(desktopPanel)
  await resize(page, phoneWidth)
  expect(await bounds(categoryPanel)).toMatchObject(phonePanel)
  await expectPageFits(page)
  await saveRecipeDraft(page, title, category)
  const editor = page.getByRole('region', { name: 'Edit draft' })
  expect(await bounds(editor)).toMatchObject(phonePanel)
  const prep = page.getByLabel('Prep time (minutes)')
  const cook = page.getByLabel('Cook time (minutes)')
  expect((await bounds(cook)).y).toBeGreaterThan((await bounds(prep)).y)
  await page.getByLabel('Annotation (optional)').fill(longWord)
  await chooseTheme(page, 'Dark')
  await expect(page.getByLabel('Annotation (optional)')).toHaveValue(longWord)
  await expectPageFits(page)
  await resize(page, desktopWidth)
  expect(await bounds(editor)).toMatchObject(desktopPanel)
  expect((await bounds(cook)).y).toBe((await bounds(prep)).y)
  expect((await bounds(page.getByLabel('Recipe title'))).width).toBe(
    (await contentBounds(editor)).width,
  )
  const step = page.getByRole('group', { name: 'Step 1', exact: true })
  expect((await bounds(page.getByLabel('Step 1 instructions'))).width).toBe(
    (await contentBounds(step)).width,
  )
  await resize(page, phoneWidth)
  await openRecipeGallery(page)
  await uploadRecipeImage(page, 'Fresh berries', 'purple')
  await expectPageFits(page)
  await expectTapTarget(page.getByRole('button', { name: 'Save alt text' }))
  await returnToRecipeEditor(page)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  await expect(page.getByText(`2 Pears (${longWord})`)).toBeVisible()
  await expectPageFits(page)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Saved', exact: true }),
  ).toBeVisible()
  await page.goto('/recipes/drafts')
  const recipeLink = page.getByRole('link', { name: title })
  await expect(recipeLink).toBeVisible()
  await expectPageFits(page)

  for (const path of ['/favorites', '/recipes']) {
    await page.goto(path)
    const card = page.getByRole('listitem').filter({ has: recipeLink })
    await expect(recipeLink).toBeVisible()
    await expect(card.getByText(category, { exact: true })).toBeVisible()
    const photo = await bounds(card.getByRole('img', { name: 'Fresh berries' }))
    expect(photo.width / photo.height).toBeCloseTo(coverRatio)
    await expectPageFits(page)
  }
})

test('recipe metadata stacks on narrow phones and keeps Favorite controls together below it', async ({
  page,
}) => {
  const narrowPhoneWidth = 320
  const category = 'Spiced fruit'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Cardamom pears', category)
  await page.getByLabel('Yield').fill('4 servings')
  await page.getByLabel('Prep time (minutes)').fill('10')
  await page.getByLabel('Cook time (minutes)').fill('25')
  await page.getByRole('button', { name: 'Publish recipe' }).click()

  const metadata = page.locator('article dl')
  const labels = metadata.getByRole('term')
  await expect(labels).toHaveText(['Yield', 'Prep time', 'Cook time'])
  await expect(metadata.getByRole('definition')).toHaveText([
    '4 servings',
    '10 min',
    '25 min',
  ])
  for (const label of await labels.all()) {
    await expect(label.locator('svg')).toBeVisible()
  }

  const save = page.getByRole('button', { name: 'Save', exact: true })
  const favorites = page.getByRole('link', { name: 'View Favorites' })
  const ingredients = page.getByRole('heading', {
    name: 'Ingredients',
    exact: true,
  })
  for (const width of [desktopWidth, narrowPhoneWidth]) {
    await resize(page, width)
    const first = await bounds(labels.first())
    const last = await bounds(labels.last())
    if (width === desktopWidth) expect(last.y).toBe(first.y)
    else expect(last.y).toBeGreaterThan(first.y)

    const header = await bounds(page.locator('article header'))
    const details = await bounds(metadata)
    const button = await bounds(save)
    const link = await bounds(favorites)
    expect(button.y).toBeGreaterThan(details.y + details.height)
    const leftSpace = button.x - header.x
    const rightSpace = header.x + header.width - (link.x + link.width)
    expect(leftSpace).toBeCloseTo(rightSpace, 1)
    expect(button.y + button.height).toBeLessThan((await bounds(ingredients)).y)
    expect(link.y).toBe(button.y)
    expect(link.x).toBeGreaterThan(button.x + button.width)
    await expectTapTarget(save)
    await expectTapTarget(favorites)
    await expectPageFits(page)
  }
})
