import { expect, test } from '@playwright/test'
import { addCategory } from './support/categories.ts'
import { saveRecipeDraft } from './support/recipes.ts'
import {
  bounds,
  desktopBreakpoint,
  expectPageFits,
  phoneWidth,
  resize,
  tabletWidth,
} from './support/layout.ts'

test('ingredient groups publish in author order and removing a group keeps its ingredients', async ({
  page,
}) => {
  await addCategory(page, 'Grouped ingredients')
  await saveRecipeDraft(page, 'Grouped pear pie', 'Grouped ingredients')

  for (const name of ['Dough', 'Filling', 'Empty group']) {
    await page.getByRole('button', { name: 'Add group', exact: true }).click()
    await page.getByRole('textbox', { name: 'Group name' }).last().fill(name)
  }
  for (const [name, group] of [
    ['Flour', 'Dough'],
    ['Butter', 'Dough'],
    ['Sugar', 'Filling'],
  ]) {
    await page
      .getByRole('button', { name: 'Add ingredient', exact: true })
      .click()
    const row = page
      .getByRole('region', { name: 'Ungrouped ingredients' })
      .getByRole('group', { name: /^Ingredient \d+$/ })
      .last()
    await row.getByRole('textbox', { name: 'Name', exact: true }).fill(name)
    await row.getByLabel('Quantity type').selectOption('count')
    await row.getByLabel('Amount').fill('1')
    if (name === 'Butter')
      await row.getByLabel('Annotation (optional)').fill('at room temperature')
    await row.getByLabel('Ingredient group').selectOption({ label: group })
  }
  const flour = page
    .getByRole('region', { name: 'Dough' })
    .getByRole('group', { name: 'Ingredient 1' })
  await flour.getByLabel('Amount').fill('0')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(flour.getByRole('alert')).toContainText('positive amount')
  await expect(flour.getByRole('alert')).toBeInViewport()
  await flour.getByLabel('Amount').fill('1')
  await page
    .getByRole('region', { name: 'Dough' })
    .getByRole('group', { name: 'Ingredient 2' })
    .getByRole('button', { name: 'Move ingredient up' })
    .click()
  const butterName = page
    .getByRole('region', { name: 'Dough' })
    .getByLabel('Name', { exact: true })
    .first()
  await expect(butterName).toHaveValue('Butter')
  await expect(butterName).toBeFocused()
  const filling = page.getByRole('region', { name: 'Filling' })
  await expect(
    filling.getByRole('button', { name: /Move ingredient/ }),
  ).toHaveCount(0)
  await filling.getByRole('button', { name: 'Move group up' }).click()
  await expect(filling.getByLabel('Group name')).toBeFocused()
  await expect(
    filling.getByRole('button', { name: 'Move group up' }),
  ).toBeDisabled()
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
  await page.getByRole('button', { name: 'Publish recipe' }).click()

  const article = page.getByRole('article')
  await expect(article).toBeVisible()
  const ingredients = article.getByRole('region', {
    name: 'Ingredients',
    exact: true,
  })
  const steps = article.getByRole('region', { name: 'Preparation steps' })
  await expect(article.getByRole('img')).toHaveCount(0)
  await expect(
    page.getByRole('region', { name: 'Recipe gallery' }),
  ).toHaveCount(0)
  for (const width of [
    phoneWidth,
    tabletWidth,
    desktopBreakpoint - 1,
    desktopBreakpoint,
  ]) {
    await resize(page, width)
    const list = await bounds(ingredients)
    const method = await bounds(steps)
    if (width < desktopBreakpoint)
      expect(method.y).toBeGreaterThanOrEqual(list.y + list.height)
    else {
      expect(method.x).toBeGreaterThanOrEqual(list.x + list.width)
      expect(method.y).toBe(list.y)
    }
    await expectPageFits(page)
  }
  await expect(ingredients.getByRole('heading', { level: 3 })).toHaveText([
    'Filling',
    'Dough',
  ])
  await expect(ingredients.getByRole('listitem')).toHaveText([
    '2 Pears',
    '1 Sugar',
    '1 Butter (at room temperature)',
    '1 Flour',
  ])

  await page.getByRole('link', { name: 'Edit recipe' }).click()
  await page
    .getByRole('region', { name: 'Dough' })
    .getByRole('button', { name: 'Remove group' })
    .click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(ingredients.getByRole('heading', { level: 3 })).toHaveText([
    'Filling',
  ])
  await expect(ingredients.getByRole('listitem')).toHaveText([
    '2 Pears',
    '1 Butter (at room temperature)',
    '1 Flour',
    '1 Sugar',
  ])

  await page.getByRole('link', { name: 'Edit recipe' }).click()
  const butter = page
    .getByRole('region', { name: 'Ungrouped ingredients' })
    .getByRole('group', { name: 'Ingredient 2', exact: true })
  await expect(butter.getByLabel('Name', { exact: true })).toHaveValue('Butter')
  await butter.getByLabel('Annotation (optional)').fill('softened')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(
    ingredients.getByText('1 Butter (softened)', { exact: true }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Edit recipe' }).click()
  await butter.getByLabel('Annotation (optional)').clear()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(ingredients.getByText('1 Butter', { exact: true })).toBeVisible()
})
