import { randomUUID } from 'node:crypto'
import { expect, test, type Route } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { addCategory } from './support/categories.ts'
import {
  bounds,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
} from './support/layout.ts'
import { publishRecipe, ratingOption, saveRating } from './support/recipes.ts'
import { signIn } from './support/sign-in.ts'

test.describe('Your rating', () => {
  test.use({ hasTouch: true })

  test('hover previews a rating and taps, clicks and arrow keys save it immediately', async ({
    page,
  }) => {
    const category = 'Star choices'
    await addCategory(page, category)
    await publishRecipe(page, 'Pear clafoutis', category)
    await resize(page, phoneWidth)
    const picker = page.getByRole('group', { name: 'Your rating' })
    await expect(page.getByRole('button', { name: 'Save rating' })).toHaveCount(
      0,
    )
    const first = ratingOption(page, '1')
    await expectTapTarget(first)
    await first.scrollIntoViewIfNeeded()
    const star = await bounds(first)
    const fourthStarIndex = 3
    const fourthStar = star.x + fourthStarIndex * star.width
    const center = star.y + star.height / 2
    await page.touchscreen.tap(star.x + star.width / 4, center)
    await expect(first).toBeChecked()
    await page.keyboard.press('ArrowLeft')
    await expect(first).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(ratingOption(page, '1.5')).toBeChecked()
    await expect(page.getByText('1.5 out of 5 · 1 rating')).toBeVisible()
    await expect(ratingOption(page, '1.5')).toBeFocused()
    await page.touchscreen.tap(star.x + (3 * star.width) / 4, center)
    await expect(first).toBeChecked()
    await page.touchscreen.tap(fourthStar + star.width / 4, center)
    await expect(ratingOption(page, '3.5')).toBeChecked()
    await expect(page.getByText('3.5 out of 5 · 1 rating')).toBeVisible()
    // The half fill must share the fourth star's outline and tap area.
    const fourth = picker.locator('.star').nth(fourthStarIndex)
    const outline = await bounds(fourth.locator('svg[fill="none"]'))
    expect(await bounds(fourth.locator('svg[fill="currentColor"]'))).toEqual(
      outline,
    )
    expect(outline.x).toBe(fourthStar)
    expect(outline.width).toBe(star.width)
    await page.touchscreen.tap(fourthStar + (3 * star.width) / 4, center)
    await expect(ratingOption(page, '4')).toBeChecked()
    const summary = page.getByText('4.0 out of 5 · 1 rating')
    await expect(summary).toBeVisible()
    const half = ratingOption(page, '2.5')
    await half.hover()
    await expect(picker.getByText('Preview 2.5 / 5')).toBeVisible()
    await expect(ratingOption(page, '4')).toBeChecked()
    await expect(summary).toBeVisible()
    await picker.getByText('Your rating').hover()
    await expect(picker.getByText('4 / 5', { exact: true })).toBeVisible()
    await ratingOption(page, '4').press('ArrowRight')
    await expect(ratingOption(page, '4.5')).toBeChecked()
    await expect(page.getByText('4.5 out of 5 · 1 rating')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await expect(summary).toBeVisible()
    await expectPageFits(page)
    await half.dispatchEvent('pointermove', { pointerType: 'pen', buttons: 0 })
    await expect(picker.getByText('Preview 2.5 / 5')).toBeVisible()
    await half.dispatchEvent('pointerleave', { pointerType: 'pen' })
    await expect(picker.getByText(/Preview/)).toHaveCount(0)
    await expect(summary).toBeVisible()
    await page.reload()
    await expect(ratingOption(page, '4')).toBeChecked()
    const ratingStart = await documentStart(page)
    await ratingOption(page, '5').click()
    await page.keyboard.press('ArrowRight')
    await expect(ratingOption(page, '5')).toBeChecked()
    await expect(page.getByText('5.0 out of 5 · 1 rating')).toBeVisible()
    await page.getByRole('button', { name: 'Remove rating' }).click()
    await expect(page.getByText('No ratings yet')).toBeVisible()
    await expect(picker.getByRole('radio', { checked: true })).toHaveCount(0)
    expect(await documentStart(page)).toBe(ratingStart)
  })
})

test('rapid rating changes save the last choice and a failed save can be retried', async ({
  page,
}) => {
  const category = 'Quick ratings'
  await addCategory(page, category)
  const recipe = await publishRecipe(page, 'Spiced pears', category)
  const firstSave = Promise.withResolvers<Route>()
  await page.route(recipe, (route) => firstSave.resolve(route), { times: 1 })
  await ratingOption(page, '2').click()
  const request = await firstSave.promise
  await ratingOption(page, '3').click()
  await page.keyboard.press('ArrowRight')
  await expect(ratingOption(page, '3.5')).toBeChecked()
  await request.continue()
  await expect(page.getByText('3.5 out of 5 · 1 rating')).toBeVisible()
  await page.reload()
  await expect(ratingOption(page, '3.5')).toBeChecked()

  await page.route(recipe, (route) => route.abort(), { times: 1 })
  await ratingOption(page, '4').click()
  await expect(page.getByRole('alert')).toContainText(
    'Couldn’t save your rating',
  )
  await expect(ratingOption(page, '3.5')).toBeChecked()
  await saveRating(page, '4')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByText('4.0 out of 5 · 1 rating')).toBeVisible()
})

test('readers without JavaScript can still submit a rating', async ({
  page,
  browser,
}) => {
  const category = 'Native ratings'
  await addCategory(page, category)
  const recipe = await publishRecipe(page, 'Pear and ginger jam', category)
  const reader = await browser.newPage({
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  })
  try {
    await reader.goto(recipe)
    await ratingOption(reader, '3.5').check()
    await reader.getByRole('button', { name: 'Save rating' }).click()
    await expect(reader.getByText('3.5 out of 5 · 1 rating')).toBeVisible()
  } finally {
    await reader.close()
  }
})

test('favorites and individual ratings are private and follow publication changes', async ({
  page,
  browser,
  request,
}) => {
  const author = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  const reader = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  const visitor = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const ownerPage = await author.newPage()
    const readerPage = await reader.newPage()
    const publicPage = await visitor.newPage()
    await signIn(
      ownerPage,
      request,
      `rating-author-${randomUUID()}@example.test`,
    )
    await signIn(
      readerPage,
      request,
      `rating-reader-${randomUUID()}@example.test`,
    )
    const title = 'Favorite baked pears'
    const category = 'Reader favorites'
    await addCategory(page, category)
    const publishedUrl = await publishRecipe(ownerPage, title, category)

    const addFavorite = ownerPage.getByRole('button', {
      name: 'Save',
      pressed: false,
      exact: true,
    })
    const removeFavorite = ownerPage.getByRole('button', {
      name: 'Saved',
      pressed: true,
      exact: true,
    })
    await expect(addFavorite).toHaveAccessibleDescription('Save to Favorites')
    await expect(addFavorite.locator('svg')).toHaveCSS('fill', 'none')
    await saveRating(ownerPage, '2.5')
    await addFavorite.press('Enter')
    await expect(removeFavorite).toHaveAccessibleDescription(
      'Remove from Favorites',
    )
    await expect(removeFavorite).toBeInViewport()
    await expect(removeFavorite).toBeFocused()
    await expect(ratingOption(ownerPage, '2.5')).toBeChecked()
    const heartColor = await removeFavorite.evaluate(
      (button) => getComputedStyle(button).color,
    )
    await expect(removeFavorite.locator('svg')).toHaveCSS('fill', heartColor)
    const rating = await bounds(
      ownerPage.getByText('2.5 out of 5 · 1 rating', { exact: true }),
    )
    const heading = await bounds(
      ownerPage.getByRole('heading', { name: title }),
    )
    const ingredients = await bounds(
      ownerPage.getByRole('heading', { name: 'Ingredients', exact: true }),
    )
    expect(rating.y).toBeGreaterThan(heading.y)
    const favorite = await bounds(removeFavorite)
    expect(rating.y).toBeLessThan(favorite.y)
    expect(favorite.y).toBeLessThan(ingredients.y)
    await ownerPage
      .getByRole('link', { name: 'View Favorites', exact: true })
      .click()
    await expect(
      ownerPage.getByRole('heading', { name: 'Favorites', exact: true }),
    ).toBeVisible()
    const card = ownerPage
      .getByRole('region', { name: 'Favorites' })
      .getByRole('listitem')
    await expect(card.getByText(category, { exact: true })).toBeVisible()
    await expect(card.getByAltText('', { exact: true })).toBeVisible()
    await card.getByRole('link', { name: title, exact: true }).click()
    await saveRating(ownerPage, '3.5')
    await expect(
      ownerPage.getByText('3.5 out of 5 · 1 rating', { exact: true }),
    ).toBeVisible()

    await readerPage
      .getByRole('link', { name: 'Favorites', exact: true })
      .click()
    await expect(
      readerPage.getByText('No favorite recipes yet.', { exact: true }),
    ).toBeVisible()
    await readerPage.goto(publishedUrl)
    await expect(readerPage.getByRole('radio', { checked: true })).toHaveCount(
      0,
    )
    await saveRating(readerPage, '2')
    await expect(
      readerPage.getByText('2.8 out of 5 · 2 ratings', { exact: true }),
    ).toBeVisible()
    await expect(
      readerPage.getByRole('button', { name: 'Save', exact: true }),
    ).toBeVisible()
    await saveRating(readerPage, '4.5')
    await expect(
      readerPage.getByText('4.0 out of 5 · 2 ratings', { exact: true }),
    ).toBeVisible()

    await publicPage.goto('/favorites')
    await expect(publicPage).toHaveURL('/profile')
    await expect(
      publicPage.getByRole('heading', { name: 'Sign in to Disher' }),
    ).toBeVisible()
    await publicPage.goto(publishedUrl)
    const summary = await bounds(
      publicPage.getByText('4.0 out of 5 · 2 ratings', { exact: true }),
    )
    expect(summary.y).toBeLessThan(
      (
        await bounds(
          publicPage.getByRole('heading', { name: 'Ingredients', exact: true }),
        )
      ).y,
    )
    await expect(
      publicPage.getByRole('group', { name: 'Your rating' }),
    ).toHaveCount(0)
    await expect(
      publicPage.getByRole('button', { name: 'Save', exact: true }),
    ).toHaveCount(0)
    await expect(
      publicPage.getByRole('link', { name: 'View Favorites' }),
    ).toHaveCount(0)

    await ownerPage.reload()
    await expect(ratingOption(ownerPage, '3.5')).toBeChecked()
    await removeFavorite.click()
    await expect(addFavorite.locator('svg')).toHaveCSS('fill', 'none')
    await expect(ratingOption(ownerPage, '3.5')).toBeChecked()
    await readerPage.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(
      readerPage.getByRole('button', {
        name: 'Saved',
        exact: true,
      }),
    ).toBeVisible()

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click()
    await ownerPage.getByRole('button', { name: 'Unpublish recipe' }).click()
    await expect(ownerPage.getByRole('status')).toHaveText(
      'Recipe unpublished.',
    )
    await readerPage
      .getByRole('link', { name: 'View Favorites', exact: true })
      .click()
    await expect(
      readerPage.getByText('No favorite recipes yet.', { exact: true }),
    ).toBeVisible()
    expect((await publicPage.reload())?.status()).toBe(404)
    const unpublishedRating = await readerPage.request.post(publishedUrl, {
      headers: { origin: new URL(publishedUrl).origin },
      form: { intent: 'save-rating', rating: '5' },
    })
    expect(unpublishedRating.status()).toBe(404)

    await ownerPage.getByRole('button', { name: 'Publish recipe' }).click()
    await expect(ratingOption(ownerPage, '3.5')).toBeChecked()
    await readerPage.reload()
    await readerPage.getByRole('link', { name: title, exact: true }).click()
    await expect(ratingOption(readerPage, '4.5')).toBeChecked()
    await expect(
      readerPage.getByRole('button', {
        name: 'Saved',
        exact: true,
      }),
    ).toBeVisible()
    await readerPage
      .getByRole('button', { name: 'Remove rating', exact: true })
      .click()
    await expect(
      readerPage.getByText('3.5 out of 5 · 1 rating', { exact: true }),
    ).toBeVisible()
    await expect(readerPage.getByRole('radio', { checked: true })).toHaveCount(
      0,
    )
    await expect(
      readerPage.getByRole('button', {
        name: 'Saved',
        exact: true,
      }),
    ).toBeVisible()
    await publicPage.reload()
    await expect(
      publicPage.getByText('3.5 out of 5 · 1 rating', { exact: true }),
    ).toBeVisible()

    await ownerPage.getByRole('link', { name: 'Edit recipe' }).click()
    await ownerPage.getByRole('button', { name: 'Unpublish recipe' }).click()
    await ownerPage.getByText('Delete draft', { exact: true }).click()
    await ownerPage
      .getByRole('button', { name: 'Delete draft permanently' })
      .click()
    await expect(ownerPage.getByRole('status')).toHaveText('Draft deleted.')
    await readerPage.goto('/favorites')
    await expect(
      readerPage.getByText('No favorite recipes yet.', { exact: true }),
    ).toBeVisible()
    await publishRecipe(ownerPage, title, category)
    await expect(
      ownerPage.getByText('No ratings yet', { exact: true }),
    ).toBeVisible()
    expect((await publicPage.reload())?.status()).toBe(404)
  } finally {
    await author.close()
    await reader.close()
    await visitor.close()
  }
})
