import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import {
  requestSignInLink,
  signedInAccount,
  signInFromForm,
} from './support/sign-in.ts'

test('the header follows sign-in and sign-out in another tab when navigating', async ({
  page,
  context,
  request,
}) => {
  const email = `tabs-${randomUUID()}@example.test`
  await page.goto('/profile')
  const signInStart = await documentStart(page)
  const link = await requestSignInLink(page, request, email)
  expect(await documentStart(page)).toBe(signInStart)
  const otherTab = await context.newPage()
  await otherTab.goto(link.url)
  await expect(otherTab.getByText(email)).toBeVisible()
  await page.getByRole('link', { name: 'Browse recipes' }).click()
  await expect(page.getByRole('link', { name: 'Profile' })).toBeVisible()
  const signOutStart = await documentStart(otherTab)
  await otherTab.getByRole('button', { name: 'Sign out' }).click()
  await expect(otherTab).toHaveURL('/')
  expect(await documentStart(otherTab)).toBe(signOutStart)
  await page.getByRole('link', { name: 'Disher', exact: true }).click()
  await expect(
    page.getByRole('link', { name: 'Sign in', exact: true }),
  ).toBeVisible()
})

test('a failed link still offers a replacement when a session is active', async ({
  page,
  request,
}) => {
  const email = `retry-${randomUUID()}@example.test`
  await page.goto('/profile')
  const link = await signInFromForm(page, request, email)
  await page.goto(link.url)
  await expect(page.getByRole('alert')).toContainText(
    'This link is no longer available.',
  )
  await signInFromForm(page, request, email, link.id)
})

test('a Visitor signs up by email and returns to the same User account', async ({
  page,
  browser,
  request,
}) => {
  const email = `disher-${randomUUID()}@example.test`
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'Sign in', exact: true }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/profile')
  const firstMessage = await signInFromForm(page, request, email)
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  const firstAccount = await signedInAccount(page)
  expect(firstAccount).toMatchObject({ email, role: 'user' })

  await page.getByRole('link', { name: 'Disher', exact: true }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Your account' })).toHaveCount(
    0,
  )
  await page.getByRole('link', { name: 'Profile' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your account' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('link', { name: 'Sign in', exact: true }),
  ).toBeVisible()

  const returningContext = await browser.newContext()
  try {
    const returningPage = await returningContext.newPage()
    await returningPage.goto(firstMessage.url)
    await expect(returningPage).toHaveURL(/\/profile\?error=/)
    await expect(returningPage.getByRole('alert')).toContainText(
      'This link is no longer available.',
    )
    await signInFromForm(returningPage, request, email, firstMessage.id)
    expect(await signedInAccount(returningPage)).toEqual(firstAccount)
  } finally {
    await returningContext.close()
  }
})
