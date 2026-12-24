import { expect, test } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import {
  bounds,
  contentBounds,
  coverRatio,
  desktopBreakpoint,
  desktopWidth,
  expectPageFits,
  expectTapTarget,
  phoneWidth,
  resize,
  tabletBreakpoint,
} from './support/layout.ts'
import {
  landingPageHero,
  openRecipeGallery,
  promoteRecipe,
  publishRecipe,
  returnToRecipeEditor,
  saveRating,
  saveRecipeDraft,
  uploadRecipeImage,
} from './support/recipes.ts'

test('Featured orders promotions by priority and leaves ten other places in Latest', async ({
  page,
  browser,
}) => {
  const category = 'Landing page selections'
  await addCategory(page, category)
  const oldest = await publishRecipe(page, 'Autumn apple cake', category)
  for (const fruit of [
    'Apricot',
    'Cherry',
    'Date',
    'Fig',
    'Kiwi',
    'Lemon',
    'Peach',
    'Pear',
    'Plum',
    'Quince',
  ]) {
    await publishRecipe(page, `${fruit} sorbet`, category)
  }
  const berry = await publishRecipe(page, 'Autumn berry cake', category)
  const newer = await publishRecipe(page, 'Autumn pear cake', category)
  await saveRecipeDraft(page, 'Autumn plum cake', category)
  await openRecipeGallery(page)
  await uploadRecipeImage(page, 'Plum cake slice', 'purple')
  await returnToRecipeEditor(page)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(
    page.getByRole('heading', { name: 'Autumn plum cake' }),
  ).toBeVisible()
  const newest = page.url()

  for (const [url, priority] of [
    [newest, '90'],
    [newer, '90'],
    [berry, '75'],
    [oldest, '100'],
  ]) {
    await page.goto(url)
    await promoteRecipe(page, priority)
  }

  const visitor = await browser.newPage({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const hero = landingPageHero(visitor)
    const featured = visitor.getByRole('region', {
      name: 'More featured recipes',
    })
    const latest = visitor.getByRole('region', { name: 'Latest recipes' })
    const cakes = featured.getByRole('link', { name: /^Autumn/ })
    await visitor.goto('/')
    await expect(visitor.getByRole('heading')).toHaveText([
      'Autumn apple cake',
      'More featured recipes',
      'Latest recipes',
    ])
    await expect(hero.getByText('Featured', { exact: true })).toBeVisible()
    await expect(
      hero.getByRole('link', { name: 'Autumn apple cake' }),
    ).toBeVisible()
    await expect(hero.getByRole('img')).toHaveCount(0)
    await expect(hero.getByRole('paragraph')).toHaveCount(0)
    await expect(cakes).toHaveText([
      'Autumn plum cake',
      'Autumn pear cake',
      'Autumn berry cake',
    ])
    await expect(latest.getByRole('link')).toHaveCount(10)
    await expect(latest.getByRole('link', { name: /^Autumn/ })).toHaveCount(0)
    const cover = featured.getByRole('img', { name: 'Plum cake slice' })
    for (const [width, columns] of [
      [phoneWidth, 1],
      [tabletBreakpoint - 1, 1],
      [tabletBreakpoint, 2],
      [desktopBreakpoint - 1, 2],
      [desktopBreakpoint, 3],
    ]) {
      await resize(visitor, width)
      await expectPageFits(visitor)
      for (const section of [featured, latest]) {
        const cards = section.getByRole('listitem')
        const firstRow = await cards.evaluateAll((items) => {
          const tops = items.map((item) => item.getBoundingClientRect().top)
          return tops.filter((top) => top === tops[0]).length
        })
        expect(firstRow).toBe(columns)
      }
      const photo = await bounds(cover)
      expect(photo.width / photo.height).toBeCloseTo(coverRatio)
      await expectTapTarget(cakes.first())
      const plum = await bounds(cakes.first())
      const pear = await bounds(cakes.nth(1))
      const cards = featured.getByRole('listitem')
      expect(plum.y - (await bounds(cards.first())).y).toBeCloseTo(
        pear.y - (await bounds(cards.nth(1))).y,
        0,
      )
    }
    await cakes.filter({ hasText: 'plum' }).click()
    await expect(visitor).toHaveURL(newest)
    await expect(visitor.getByLabel('Promotion priority')).toHaveCount(0)
    await expect(
      visitor.getByRole('button', { name: 'Remove promotion' }),
    ).toHaveCount(0)
    const denied = await visitor.request.post(newest, {
      headers: { origin: new URL(newest).origin },
      form: { intent: 'remove-promotion' },
    })
    expect(denied.status()).toBe(401)

    await page.getByLabel('Promotion priority').fill('1')
    await page.getByRole('button', { name: 'Update priority' }).click()
    await expect(page.getByRole('status')).toHaveText('Priority updated.')
    await expect(page.getByLabel('Promotion priority')).toHaveValue('1')
    await visitor.goto('/')
    await expect(hero.getByRole('heading')).toHaveText('Autumn plum cake')
    await expect(
      hero.getByRole('img', { name: 'Plum cake slice' }),
    ).toBeVisible()
    await expect(cakes).toHaveText([
      'Autumn pear cake',
      'Autumn berry cake',
      'Autumn apple cake',
    ])
    await expect(latest.getByRole('link', { name: /^Autumn/ })).toHaveCount(0)
    await visitor.getByRole('link', { name: 'Browse recipes' }).click()
    const catalog = visitor.getByRole('region', { name: 'Published recipes' })
    await expect(catalog.getByRole('link', { name: /^Autumn/ })).toHaveText([
      'Autumn apple cake',
      'Autumn berry cake',
      'Autumn pear cake',
      'Autumn plum cake',
    ])
  } finally {
    await visitor.close()
  }
})

test('the hero previews the selected cover, description and public score in one link', async ({
  page,
  browser,
}) => {
  const title = 'Golden pear tart with toasted almonds and cardamom cream'
  const category = 'Featured desserts'
  const description =
    'Thinly sliced pears fan out over an almond filling in a crisp pastry shell. ' +
    'Serve warm with a spoonful of whipped cardamom cream and a handful of toasted almonds. ' +
    'For the best texture, let the tart rest for a few minutes before you cut it.'
  await addCategory(page, category)
  await saveRecipeDraft(page, title, category)
  await page.getByLabel('Description').fill(description)
  await openRecipeGallery(page)
  await uploadRecipeImage(page, 'Almonds', 'gold')
  await uploadRecipeImage(page, 'Pear tart', 'white', {
    width: 600,
    height: 1200,
  })
  const second = page.getByRole('region', { name: 'Image 2' })
  await second.getByRole('button', { name: 'Set as cover' }).click()
  await expect(second.getByText('Cover image', { exact: true })).toBeVisible()
  await returnToRecipeEditor(page)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  const publicUrl = page.url()
  await promoteRecipe(page, '100')
  const cover = await page
    .getByRole('img', { name: 'Pear tart' })
    .getAttribute('src')
  if (!cover) throw new Error('Missing cover.')
  const visitor = await browser.newPage({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const hero = landingPageHero(visitor)
    const link = hero.getByRole('link', { name: title })
    const image = hero.getByRole('img', { name: 'Pear tart' })
    const latest = visitor.getByRole('region', { name: 'Latest recipes' })
    const card = latest.getByRole('listitem').first()
    await visitor.goto('/')
    await expect(hero.getByRole('link')).toHaveCount(1)
    await expect(link.getByText('View recipe')).toBeVisible()
    await expect(image).toHaveAttribute('src', cover)
    await expect(image).toHaveCSS('object-fit', 'cover')
    await expect(hero.getByText(category)).toBeVisible()
    await expect(hero.getByText('No ratings yet')).toBeVisible()
    for (const [rating, summary] of [
      ['4', '4.0 out of 5 · 1 rating'],
      ['3.5', '3.5 out of 5 · 1 rating'],
    ]) {
      await saveRating(page, rating)
      await expect(page.getByText(summary)).toBeVisible()
      await visitor.reload()
      await expect(hero.getByText(summary)).toBeVisible()
      await expect(visitor.getByRole('radio')).toHaveCount(0)
    }

    for (const width of [
      phoneWidth,
      tabletBreakpoint - 1,
      tabletBreakpoint,
      desktopWidth,
    ]) {
      await resize(visitor, width)
      await expectPageFits(visitor)
      const banner = await bounds(link)
      const frame = await contentBounds(link)
      const crop = await bounds(image)
      const heading = await bounds(hero.getByRole('heading', { name: title }))
      if (width < tabletBreakpoint) {
        expect(banner).toMatchObject({ x: 0, width })
        expect(crop).toMatchObject({ x: 0, y: frame.y, width })
        expect(crop.width / crop.height).toBeCloseTo(coverRatio)
        expect(heading.y).toBeGreaterThan(crop.y + crop.height)
      } else {
        const grid = await bounds(latest)
        expect(banner).toMatchObject({ x: grid.x, width: grid.width })
        expect(crop).toEqual(frame)
        expect(heading.x).toBeLessThan(crop.x + crop.width / 2)
      }
      const lines = await hero
        .getByText(description)
        .evaluate(
          (element) =>
            element.clientHeight /
            parseFloat(getComputedStyle(element).lineHeight),
        )
      expect(lines).toBeCloseTo(3, 1)

      await card.hover()
      const cardBorder = await card.evaluate(
        (el) => getComputedStyle(el).borderTopColor,
      )
      const restingBorder = await link.evaluate(
        (el) => getComputedStyle(el).borderTopColor,
      )
      await link.hover()
      if (width < tabletBreakpoint) {
        await expect(link).toHaveCSS('border-top-color', restingBorder)
      } else {
        await expect(link).toHaveCSS('border-color', cardBorder)
      }
    }

    await link.focus()
    await visitor.keyboard.press('Enter')
    await expect(visitor).toHaveURL(publicUrl)
    await expect(visitor.getByText(description)).toBeVisible()
    await expect(visitor.getByText('3.5 out of 5 · 1 rating')).toBeVisible()
    await visitor.getByRole('button', { name: 'View Almonds' }).click()
    await expect(visitor.getByRole('img', { name: 'Almonds' })).toBeVisible()
    await visitor.getByRole('link', { name: 'Disher', exact: true }).click()
    await expect(image).toHaveAttribute('src', cover)
  } finally {
    await visitor.close()
  }
})
