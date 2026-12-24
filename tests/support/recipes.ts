import { expect, type Page } from '@playwright/test'
import sharp from 'sharp'

export async function openRecipeGallery(page: Page) {
  await page.getByRole('link', { name: 'Manage images', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Manage images' }),
  ).toBeVisible()
}

export async function returnToRecipeEditor(page: Page) {
  await page.getByRole('link', { name: 'Back to recipe editor' }).click()
  await expect(page.getByLabel('Recipe title')).toBeVisible()
}

export async function uploadRecipeImage(
  page: Page,
  description: string,
  background: string,
  size = { width: 40, height: 30 },
) {
  const images = page.getByRole('region', { name: /^Image \d+$/ })
  const previousCount = await images.count()
  const buffer = await sharp({ create: { ...size, channels: 3, background } })
    .png()
    .toBuffer()
  await page
    .getByLabel('Upload image')
    .setInputFiles({ name: 'recipe.png', mimeType: 'image/png', buffer })
  await page.getByLabel('Alt text (optional)').fill(description)
  await page.getByRole('button', { name: 'Add image', exact: true }).click()
  await expect(images).toHaveCount(previousCount + 1)
  await expect(page.getByRole('status')).toHaveText('Image added.')
}

export async function saveRecipeDraft(
  page: Page,
  title: string,
  category: string,
) {
  await page.goto('/recipes/drafts')
  await page.getByRole('link', { name: 'New draft' }).click()
  await page.getByRole('textbox', { name: 'Recipe title' }).fill(title)
  await page
    .getByLabel('Category', { exact: true })
    .selectOption({ label: category })
  await page.getByRole('button', { name: 'Add ingredient' }).click()
  const ingredient = page.getByRole('group', { name: 'Ingredient 1' })
  await ingredient.getByLabel('Name', { exact: true }).fill('Pears')
  await ingredient.getByLabel('Quantity type').selectOption('count')
  await ingredient.getByLabel('Amount').fill('2')
  await page.getByRole('button', { name: 'Add step' }).click()
  await page
    .getByRole('textbox', { name: 'Step 1 instructions' })
    .fill('Slice the pears.')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page.getByRole('status')).toHaveText('Draft saved.')
}

export async function publishRecipe(
  page: Page,
  title: string,
  category: string,
) {
  await saveRecipeDraft(page, title, category)
  await page.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  return page.url()
}

export async function promoteRecipe(page: Page, priority?: string) {
  if (priority !== undefined)
    await page.getByLabel('Promotion priority').fill(priority)
  await page.getByRole('button', { name: 'Promote recipe' }).click()
  await expect(
    page.getByRole('button', { name: 'Remove promotion' }),
  ).toBeVisible()
}

export async function addRecipeTag(page: Page, name: string) {
  await page.getByLabel('Tag name').fill(name)
  await page.getByRole('button', { name: `Add “${name}”`, exact: true }).click()
}

export function landingPageHero(page: Page) {
  return page.getByRole('region', { name: 'Featured recipe', exact: true })
}

export function ratingOption(page: Page, rating: string) {
  return page.getByRole('radio', { name: `${rating} out of 5`, exact: true })
}

export async function saveRating(page: Page, rating: string) {
  await ratingOption(page, rating).check()
  await expect(
    page.getByRole('group', { name: 'Your rating' }),
  ).toHaveAttribute('aria-busy', 'false')
  await expect(
    page.getByRole('button', { name: 'Remove rating', exact: true }),
  ).toBeVisible()
  await expect(ratingOption(page, rating)).toBeChecked()
}
