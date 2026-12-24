import { expect, test, type Route } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { addCategory } from './support/categories.ts'
import {
  openRecipeGallery,
  returnToRecipeEditor,
  saveRating,
  saveRecipeDraft,
  uploadRecipeImage,
} from './support/recipes.ts'
import {
  bounds,
  coverRatio,
  desktopWidth,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
} from './support/layout.ts'

test('authors can pin the automatic cover and confirm removal beside just one image', async ({
  page,
}) => {
  const category = 'Cover choices'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Ginger pear slices', category)
  await openRecipeGallery(page)
  const galleryStart = await documentStart(page)
  await uploadRecipeImage(page, 'Sliced pears', 'gold')
  await expect(page.getByLabel('Upload image')).toHaveValue('')
  await expect(page.getByLabel('Alt text (optional)')).toHaveValue('')
  const first = page.getByRole('region', { name: 'Image 1', exact: true })
  const second = page.getByRole('region', { name: 'Image 2', exact: true })
  const automatic = first.getByText('First image used automatically')
  await expect(automatic).toBeVisible()
  const thumbnail = first.getByRole('img', { name: 'Sliced pears' })
  const altText = first.getByLabel('Alt text')
  await resize(page, phoneWidth)
  const stacked = await bounds(thumbnail)
  expect((await bounds(altText)).y).toBeGreaterThan(stacked.y + stacked.height)
  await resize(page, desktopWidth)
  const beside = await bounds(thumbnail)
  expect((await bounds(altText)).x).toBeGreaterThan(beside.x + beside.width)
  await expect(first.getByRole('button', { name: /Move image/ })).toHaveCount(0)
  await first.getByRole('button', { name: 'Set as cover' }).click()
  await expect(first.getByRole('status')).toHaveText('Cover image selected.')
  await expect(automatic).toHaveCount(0)
  await uploadRecipeImage(page, 'Whole pears', 'green')
  await second.getByLabel('Alt text').fill('Whole pears on a board')
  await first.getByLabel('Alt text').fill('Pears with ginger')
  await first.getByRole('button', { name: 'Save alt text' }).click()
  await expect(first.getByRole('status')).toHaveText('Alt text saved.')
  await expect(
    first.getByRole('button', { name: 'Move image up' }),
  ).toBeDisabled()
  await first.getByRole('button', { name: 'Move image down' }).click()
  await expect(second).toBeFocused()
  await expect(first.getByLabel('Alt text')).toHaveValue(
    'Whole pears on a board',
  )
  await expect(
    second.getByRole('img', { name: 'Pears with ginger' }),
  ).toBeVisible()
  await expect(second.getByText('Cover image', { exact: true })).toBeVisible()
  const remove = second.getByRole('button', { name: 'Remove image' })
  const confirm = page.getByRole('button', { name: 'Confirm removal' })
  await resize(page, phoneWidth)
  await remove.click()
  await expect(second.getByText(/permanent/i)).toBeVisible()
  await expectTapTarget(confirm)
  await expectPageFits(page)
  await page.keyboard.press('Escape')
  await expect(remove).toBeFocused()
  await expect(confirm).toHaveCount(0)
  const removeFirst = first.getByRole('button', { name: 'Remove image' })
  await removeFirst.click()
  await remove.click()
  await expect(confirm).toHaveCount(1)
  const cancel = second.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeFocused()
  await cancel.click()
  await expect(remove).toBeFocused()
  expect(await documentStart(page)).toBe(galleryStart)
  await page.reload()
  const removalStart = await documentStart(page)
  await expect(
    second.getByRole('img', { name: 'Pears with ginger' }),
  ).toBeVisible()
  await remove.click()
  await confirm.click()
  await expect(first).toBeFocused()
  await expect(automatic).toBeVisible()
  await expect(first.getByRole('img', { name: 'Whole pears' })).toBeVisible()
  await removeFirst.click()
  await confirm.click()
  await expect(first).toHaveCount(0)
  await expect(page.getByLabel('Upload image')).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('Image removed.')
  expect(await documentStart(page)).toBe(removalStart)
})

test('a saved recipe gallery supplies its cover and follows publication visibility', async ({
  page,
  browser,
}) => {
  const category = 'Gallery recipes'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Gallery pears', category)
  const description = page.getByRole('textbox', {
    name: 'Description',
    exact: true,
  })
  await description.fill('A recipe description still being edited.')
  const tabs = page.context().pages().length
  await openRecipeGallery(page)
  expect(page.context().pages()).toHaveLength(tabs)

  const landscape = { width: 1200, height: 600 }
  await uploadRecipeImage(page, 'Red pears', 'red', landscape)
  const portrait = { width: 500, height: 1500 }
  await uploadRecipeImage(page, 'Green pears', 'green', portrait)
  for (const stage of ['Peeled', 'Sliced']) {
    await uploadRecipeImage(page, `${stage} pears`, 'gold')
  }
  await uploadRecipeImage(page, '', 'orange')
  const second = page.getByRole('region', { name: 'Image 2' })
  await second.getByRole('button', { name: 'Set as cover' }).click()
  await expect(second.getByText('Cover image', { exact: true })).toBeVisible()
  const thumbnail = await second
    .getByRole('img', { name: 'Green pears' })
    .getAttribute('src')
  if (!thumbnail) throw new Error('Missing gallery thumbnail.')

  const visitor = await browser.newContext({
    hasTouch: true,
    storageState: { cookies: [], origins: [] },
  })
  try {
    const publicPage = await visitor.newPage()
    expect((await publicPage.request.get(thumbnail)).status()).toBe(404)
    await returnToRecipeEditor(page)
    await expect(description).toHaveValue(
      'A recipe description still being edited.',
    )
    await page.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(page).toHaveURL(/\/recipes\/gallery-pears$/)
    const publicUrl = page.url()
    const redPhoto = page.getByRole('button', { name: 'View Red pears' })
    await redPhoto.click()
    await expect(redPhoto).toHaveAttribute('aria-pressed', 'true')
    await saveRating(page, '4')
    await expect(redPhoto).toHaveAttribute('aria-pressed', 'true')

    await publicPage.goto('/recipes')
    const card = publicPage
      .getByRole('listitem')
      .filter({ has: publicPage.getByRole('link', { name: 'Gallery pears' }) })
    const crop = card.getByRole('img', { name: 'Green pears' })
    await expect(crop).toHaveAttribute('src', thumbnail)
    await expect(crop).toHaveCSS('object-fit', 'cover')
    const preview = await bounds(crop)
    expect(preview.width / preview.height).toBeCloseTo(coverRatio)
    await card.getByRole('link', { name: 'Gallery pears' }).click()
    const gallery = publicPage.getByRole('region', { name: 'Recipe gallery' })
    const green = gallery.getByRole('img', { name: 'Green pears' })
    const mainPhoto = await bounds(green)
    expect(mainPhoto.height).toBeLessThan(publicPage.viewportSize()!.height)
    expect(mainPhoto.width).toBe((await bounds(gallery)).width)
    await expect(green).toHaveCSS('object-fit', 'cover')
    await resize(publicPage, phoneWidth)
    await expectPageFits(publicPage)
    const phonePhoto = await bounds(green)
    expect(phonePhoto.width).toBe((await bounds(gallery)).width)
    expect(phonePhoto.height).toBe(phonePhoto.width)
    const photos = gallery.getByRole('button')
    const selected = gallery.getByRole('button', { pressed: true })
    await expect(gallery.getByRole('link')).toHaveCount(0)
    await expect(photos).toHaveCount(5)
    await expect(photos.first()).toHaveAccessibleName('View Red pears')
    await expect(photos.nth(1)).toHaveAccessibleName('View Green pears')
    await expect(photos.last()).toHaveAccessibleName('View image 5')
    await expect(selected).toHaveAccessibleName('View Green pears')
    await expectTapTarget(photos.first())
    expect((await bounds(photos.last())).y).toBeGreaterThan(
      (await bounds(photos.first())).y,
    )
    const mainPhotoUrl = await green.getAttribute('src')
    if (!mainPhotoUrl) throw new Error('Missing main photo URL.')
    const response = await publicPage.request.get(mainPhotoUrl)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('image/webp')

    const firstPosition = await bounds(photos.first())
    await photos.first().tap()
    const red = gallery.getByRole('img', { name: 'Red pears' })
    await expect(red).toHaveCSS('object-fit', 'cover')
    expect(await bounds(red)).toEqual(phonePhoto)
    await expect(selected).toHaveAccessibleName('View Red pears')
    expect(await bounds(photos.first())).toEqual(firstPosition)
    await expect(publicPage).toHaveURL(publicUrl)
    await photos.first().press('Tab')
    await expect(photos.nth(1)).toBeFocused()
    await publicPage.keyboard.press('Enter')
    await expect(selected).toHaveAccessibleName('View Green pears')
    await expect(photos.nth(1)).toBeFocused()
    await photos.nth(2).press('Space')
    await expect(
      gallery.getByRole('img', { name: 'Peeled pears' }),
    ).toBeVisible()
    await expect(photos.nth(2)).toBeFocused()
    await expectPageFits(publicPage)
    await photos.first().click()
    await expect(selected).toHaveAccessibleName('View Red pears')
    await publicPage.goBack()
    await expect(publicPage).toHaveURL('/recipes')
    await expect(crop).toHaveAttribute('src', thumbnail)
    await publicPage.goto(publicUrl)
    await expect(selected).toHaveAccessibleName('View Green pears')

    await page.getByRole('link', { name: 'Edit recipe' }).click()
    const unsavedDescription = 'A change to the published recipe.'
    await description.fill(unsavedDescription)
    await openRecipeGallery(page)
    await second.getByRole('button', { name: 'Move image up' }).click()
    const first = page.getByRole('region', { name: 'Image 1' })
    await expect(first.getByRole('img', { name: 'Green pears' })).toBeVisible()
    await first.getByRole('button', { name: 'Remove image' }).click()
    await first.getByRole('button', { name: 'Confirm removal' }).click()
    await expect(first.getByRole('img', { name: 'Red pears' })).toBeVisible()
    await publicPage.reload()
    await expect(publicPage.getByText(unsavedDescription)).toHaveCount(0)
    const remaining = await publicPage
      .getByRole('img', { name: 'Red pears' })
      .getAttribute('src')
    if (!remaining) throw new Error('Missing fallback cover.')
    await expect(selected).toHaveAccessibleName('View Red pears')
    expect((await publicPage.request.get(mainPhotoUrl)).status()).toBe(404)

    await returnToRecipeEditor(page)
    await expect(description).toHaveValue(unsavedDescription)
    await page.getByRole('button', { name: 'Unpublish recipe' }).click()
    await expect(page.getByRole('status')).toHaveText('Recipe unpublished.')
    expect((await publicPage.request.get(remaining)).status()).toBe(404)
  } finally {
    await visitor.close()
  }
})

test('only the latest photo choice can replace the main photo or report a loading error', async ({
  page,
}) => {
  const category = 'Gallery loading'
  await addCategory(page, category)
  await saveRecipeDraft(page, 'Pear compote', category)
  await openRecipeGallery(page)
  for (const [name, color] of [
    ['Whole', 'green'],
    ['Peeled', 'yellow'],
    ['Diced', 'white'],
    ['Cooked', 'gold'],
  ]) {
    await uploadRecipeImage(page, name, color)
  }
  await returnToRecipeEditor(page)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  const gallery = page.getByRole('region', { name: 'Recipe gallery' })
  const choice = (name: string) =>
    gallery.getByRole('button', { name: `View ${name}` })
  const error = gallery.getByRole('alert')

  async function expectPhoto(name: string) {
    await expect(gallery.getByRole('img')).toHaveAccessibleName(name)
    await expect(
      gallery.getByRole('button', { pressed: true }),
    ).toHaveAccessibleName(`View ${name}`)
  }

  async function holdPhoto(name: string) {
    const pending = Promise.withResolvers<Route>()
    await page.route('**/images/*/display', (route) => pending.resolve(route), {
      times: 1,
    })
    await choice(name).click()
    return pending.promise
  }

  await expectPhoto('Whole')
  const late = await holdPhoto('Peeled')
  await expectPhoto('Whole')
  await choice('Diced').click()
  await expectPhoto('Diced')
  await late.continue()
  await (await late.request().response())?.finished()
  await expectPhoto('Diced')

  const cancelled = await holdPhoto('Cooked')
  await choice('Diced').click()
  await cancelled.abort()
  await cancelled.request().response()
  await expectPhoto('Diced')
  await expect(error).toHaveCount(0)

  const failed = await holdPhoto('Whole')
  await failed.abort()
  await expect(error).toContainText('Try again')
  await expectPhoto('Diced')
  await expect(choice('Whole')).toBeFocused()
  await choice('Whole').click()
  await expectPhoto('Whole')
  await expect(error).toHaveCount(0)

  const reselected = await holdPhoto('Peeled')
  await choice('Whole').click()
  await choice('Peeled').click()
  await reselected.continue()
  await expectPhoto('Peeled')
  await expect(error).toHaveCount(0)
})
