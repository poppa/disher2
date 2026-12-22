import { expect, type Page } from '@playwright/test'

export async function addCategory(
  page: Page,
  name: string,
  parent = 'Top level',
) {
  await page.goto('/admin/categories')
  await page.getByRole('textbox', { name: 'Category name' }).fill(name)
  await page.getByLabel('Parent category').selectOption({ label: parent })
  await page.getByRole('button', { name: 'Add category' }).click()
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible()
}
