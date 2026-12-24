import { expect, test } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import {
  bounds,
  chooseTheme,
  contrast,
  contentBounds,
  coverRatio,
  desktopWidth,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
  tabletWidth,
} from './support/layout.ts'
import {
  openRecipeGallery,
  promoteRecipe,
  publishRecipe,
  ratingOption,
  returnToRecipeEditor,
  saveRating,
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
  const save = page.getByRole('button', { name: 'Save draft' })
  const publish = page.getByRole('button', { name: 'Publish recipe' })
  await expect(save).toBeInViewport()
  await expect(save).toHaveText('Save', { useInnerText: true })
  await expect(publish).toHaveText('Publish', { useInnerText: true })
  expect((await bounds(save)).y).toBe((await bounds(publish)).y)
  expect((await bounds(cook)).y).toBeGreaterThan((await bounds(prep)).y)
  await page.getByLabel('Annotation (optional)').fill(longWord)
  await chooseTheme(page, 'Dark')
  await expect(page.getByLabel('Annotation (optional)')).toHaveValue(longWord)
  await expectPageFits(page)
  await resize(page, desktopWidth)
  expect(await bounds(editor)).toMatchObject(desktopPanel)
  await expect(save).toHaveText('Save draft')
  await expect(publish).toHaveText('Publish recipe')
  const details = editor.getByRole('region', { name: 'Recipe details' })
  expect((await bounds(page.getByLabel('Yield'))).y).toBe(
    (await bounds(prep)).y,
  )
  expect((await bounds(cook)).y).toBe((await bounds(prep)).y)
  expect((await bounds(page.getByLabel('Recipe title'))).width).toBe(
    (await contentBounds(details)).width,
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

test('checking preparation steps keeps the instructions in place during cooking', async ({
  page,
}) => {
  const category = 'Poached fruit'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Vanilla poached pears', category)
  const simmer =
    'Simmer the pears with the vanilla until tender, turning them occasionally so they cook evenly.\nLeave to cool in the syrup.'
  const finish = 'Serve with a spoonful of whipped cream.'
  for (const [index, text] of [simmer, finish].entries()) {
    await page.getByRole('button', { name: 'Add step' }).click()
    await page.getByLabel(`Step ${index + 2} instructions`).fill(text)
  }
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  const steps = page
    .getByRole('article')
    .getByRole('region', { name: 'Preparation steps' })
  const second = steps.getByRole('checkbox', { name: 'Step 2' })
  const last = steps.getByRole('checkbox', { name: 'Step 3' })
  const check = steps.getByRole('listitem').nth(1).locator('svg')
  for (const width of [phoneWidth, tabletWidth, desktopWidth]) {
    await resize(page, width)
    await expectTapTarget(second)
    const before = await bounds(last)
    await second.check()
    await expect(check).toBeVisible()
    expect(await bounds(last)).toEqual(before)
    await expectPageFits(page)
    await second.uncheck()
    await expect(check).toBeHidden()
  }
  await second.check()
  await saveRating(page, '4')
  await expect(second).toBeChecked()
})

test('recipe footer keeps the stars and the promotion controls in compact rows', async ({
  page,
}) => {
  const narrowPhoneWidth = 320
  const category = 'Recipe footer'
  await addCategory(page, category)
  await publishRecipe(page, 'Cinnamon porridge', category)
  await saveRating(page, '4.5')
  await promoteRecipe(page)
  const priority = page.getByLabel('Promotion priority')
  // Measure the widest value without changing the hero in the shared catalog.
  await priority.fill('100')
  const update = page.getByRole('button', { name: 'Update priority' })
  const remove = page.getByRole('button', { name: 'Remove promotion' })
  const clear = page.getByRole('button', { name: 'Remove rating' })
  for (const width of [
    narrowPhoneWidth,
    phoneWidth,
    tabletWidth,
    desktopWidth,
  ]) {
    await resize(page, width)
    const stars = await bounds(ratingOption(page, '1'))
    const input = await bounds(priority)
    expect((await bounds(clear)).y).toBeCloseTo(stars.y)
    expect((await bounds(update)).y).toBeCloseTo(input.y)
    expect((await bounds(remove)).y).toBeCloseTo(input.y)
    if (width === desktopWidth) expect(input.y).toBeCloseTo(stars.y)
    if (width === narrowPhoneWidth)
      expect(input.y).toBeGreaterThan(stars.y + stars.height)
    for (const control of [clear, priority, update, remove])
      await expectTapTarget(control)
    await expectPageFits(page)
  }
  await remove.click()
  await expect(
    page.getByRole('button', { name: 'Promote recipe' }),
  ).toBeVisible()
})

test('authors can edit and reorder ingredients, groups and steps without losing keyboard focus', async ({
  page,
}) => {
  await resize(page, phoneWidth)
  await page.goto('/recipes/drafts/new')
  const add = page.getByRole('button', { name: 'Add ingredient', exact: true })
  await add.press('Enter')
  const first = page.getByRole('group', { name: 'Ingredient 1', exact: true })
  const name = first.getByLabel('Name', { exact: true })
  await expect(name).toBeFocused()
  await expect(
    first.getByRole('button', { name: /Move ingredient/ }),
  ).toHaveCount(0)
  const amount = first.getByLabel('Amount')
  const unit = first.getByLabel('Unit')
  expect((await bounds(amount)).y).toBe((await bounds(unit)).y)
  await name.fill('Salt')
  await resize(page, desktopWidth)
  for (const field of [first.getByLabel('Quantity type'), amount, unit]) {
    expect((await bounds(field)).y).toBe((await bounds(name)).y)
  }
  await resize(page, phoneWidth)
  await add.press('Enter')
  const second = page.getByRole('group', { name: 'Ingredient 2', exact: true })
  const secondName = second.getByLabel('Name', { exact: true })
  await expect(secondName).toBeFocused()
  const headingFont = await page
    .getByRole('heading', { name: 'Ingredients', exact: true })
    .evaluate((node) => getComputedStyle(node).fontFamily)
  await expect(second.getByRole('heading')).toHaveCSS(
    'font-family',
    headingFont,
  )
  const focused = await bounds(secondName)
  expect(focused.y + focused.height).toBeLessThan(
    (await bounds(page.getByRole('button', { name: 'Save draft' }))).y,
  )
  await secondName.fill('Pepper')
  const up = second.getByRole('button', { name: 'Move ingredient up' })
  await expectTapTarget(up)
  await expect(
    first.getByRole('button', { name: 'Move ingredient up' }),
  ).toBeDisabled()
  await expect(
    second.getByRole('button', { name: 'Move ingredient down' }),
  ).toBeDisabled()
  await up.press('Enter')
  await expect(name).toHaveValue('Pepper')
  await expect(name).toBeFocused()
  const remove = first.getByRole('button', { name: 'Remove ingredient' })
  await remove.click()
  await expect(name).toHaveValue('Salt')
  await expect(name).toBeFocused()
  await remove.click()
  await expect(add).toBeFocused()
  const addGroup = page.getByRole('button', { name: 'Add group', exact: true })
  await addGroup.press('Enter')
  const groupName = page.getByLabel('Group name')
  await expect(groupName).toBeFocused()
  await groupName.fill('Filling')
  const filling = page.getByRole('region', { name: 'Filling' })
  const addToGroup = filling.getByRole('button', {
    name: 'Add ingredient to group',
  })
  await addToGroup.press('Enter')
  await expect(filling.getByLabel('Name', { exact: true })).toBeFocused()
  await expectTapTarget(addToGroup)
  await expectTapTarget(addGroup)
  const group = await bounds(filling)
  const ingredient = await bounds(first)
  const action = await bounds(addToGroup)
  expect(action.x + action.width / 2).toBeCloseTo(group.x + group.width / 2, 1)
  expect(action.y).toBeGreaterThan(ingredient.y + ingredient.height)
  expect((await bounds(addGroup)).y).toBeLessThan((await bounds(add)).y)
  await remove.click()
  await expect(addToGroup).toBeFocused()
  await page.getByRole('button', { name: 'Add step' }).press('Enter')
  await expect(page.getByLabel('Step 1 instructions')).toBeFocused()
  await expectPageFits(page)
})

test('editor fields have contrast and stay clear of Save while tabbing and zooming', async ({
  page,
}) => {
  const minimumText = 4.5
  const minimumControl = 3
  const shortViewport = { width: 320, height: 420 }
  await page.goto('/recipes/drafts/new')
  const details = page.getByRole('region', { name: 'Recipe details' })
  const title = page.getByLabel('Recipe title')
  const actions = page.getByRole('group', { name: 'Recipe actions' })
  for (const theme of ['Light', 'Dark'] as const) {
    await resize(page, tabletWidth)
    await chooseTheme(page, theme)
    const panel = await details.evaluate((node) => {
      // Resolve the mixed tint into the same sRGB representation as the input.
      const context = document.createElement('canvas').getContext('2d')!
      context.fillStyle = getComputedStyle(node).backgroundColor
      context.fillRect(0, 0, 1, 1)
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data
      return `rgb(${r}, ${g}, ${b})`
    })
    const field = await title.evaluate((node) => {
      const { color, backgroundColor, borderColor } = getComputedStyle(node)
      return { color, backgroundColor, borderColor }
    })
    expect(field.backgroundColor).not.toBe(panel)
    expect(contrast(field.color, field.backgroundColor)).toBeGreaterThanOrEqual(
      minimumText,
    )
    expect(contrast(field.borderColor, panel)).toBeGreaterThanOrEqual(
      minimumControl,
    )
    await title.focus()
    await expect(title).toHaveCSS('outline-style', 'solid')
    const ring = await title.evaluate(
      (node) => getComputedStyle(node).outlineColor,
    )
    expect(contrast(ring, panel)).toBeGreaterThanOrEqual(minimumControl)
    await expectPageFits(page)
  }

  await resize(page, phoneWidth)
  await page.getByRole('button', { name: 'Add ingredient' }).click()
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(actions.getByRole('status')).toHaveText('Draft saved.')
  const unit = page.getByLabel('Unit', { exact: true })
  const annotation = page.getByLabel('Annotation (optional)')
  await unit.focus()
  await annotation.evaluate((node) => node.scrollIntoView({ block: 'end' }))
  await page.keyboard.press('Tab')
  await expect(annotation).toBeFocused()
  await expect
    .poll(async () => {
      const field = await bounds(annotation)
      return field.y + field.height <= (await bounds(actions)).y
    })
    .toBe(true)
  await expect(annotation).toBeInViewport({ ratio: 1 })
  await page.setViewportSize(shortViewport)
  await expect(actions).toBeInViewport()
  await page.addStyleTag({ content: ':root { font-size: 200% }' })
  const description = page.getByLabel('Description')
  await description.focus()
  await description.evaluate((node) => node.scrollIntoView({ block: 'center' }))
  await expect(description).toBeInViewport({ ratio: 1 })
  await expect(actions).not.toBeInViewport()
  await expect(description).toBeFocused()
  await expectPageFits(page)
  const save = actions.getByRole('button', { name: 'Save draft' })
  const publish = actions.getByRole('button', { name: 'Publish recipe' })
  expect((await bounds(publish)).y).toBeGreaterThan((await bounds(save)).y)
  await page.getByRole('button', { name: 'Add step' }).click()
  await expect(page.getByLabel('Step 1 instructions')).toBeInViewport()
})
