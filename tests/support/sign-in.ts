import { expect, type APIRequestContext, type Page } from '@playwright/test'

const mailpitOrigin = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025'
const inboxWaitMs = 10_000

export async function requestSignInLink(
  page: Page,
  inbox: APIRequestContext,
  email: string,
  previousId?: string,
) {
  await page.getByRole('textbox', { name: 'Email address' }).fill(email)
  await page.getByRole('button', { name: 'Send sign-in link' }).click()
  await expect(
    page.getByRole('heading', { name: 'Check your inbox' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Open Mailpit inbox' }),
  ).toHaveAttribute('href', new URL(mailpitOrigin).origin)
  return readSignInLink(inbox, email, previousId)
}

async function readSignInLink(
  request: APIRequestContext,
  email: string,
  previousId?: string,
) {
  const search = new URL('/api/v1/search', mailpitOrigin)
  search.searchParams.set('query', `to:${email}`)

  const latestMessageId = async () => {
    const response = await request.get(search.href)
    expect(response.ok()).toBe(true)
    const { messages }: { messages: { ID: string }[] | null } =
      await response.json()
    return messages?.find(({ ID }) => ID !== previousId)?.ID
  }

  await expect.poll(latestMessageId, { timeout: inboxWaitMs }).toBeDefined()
  const id = await latestMessageId()
  const response = await request.get(
    new URL(`/api/v1/message/${id}`, mailpitOrigin).href,
  )
  expect(response.ok()).toBe(true)
  const { Text }: { Text: string } = await response.json()
  const url = Text.split(/\s+/).find(
    (word) => URL.canParse(word) && new URL(word).protocol === 'http:',
  )
  if (!id || !url) throw new Error('Mailpit did not receive a sign-in link.')
  return { id, url }
}

export async function signInFromForm(
  page: Page,
  inbox: APIRequestContext,
  email: string,
  previousId?: string,
) {
  const link = await requestSignInLink(page, inbox, email, previousId)
  await page.goto(link.url)
  await expect(page).toHaveURL('/profile')
  await expect(
    page.getByRole('heading', { name: 'Your account' }),
  ).toBeVisible()
  return link
}

export async function signIn(
  page: Page,
  inbox: APIRequestContext,
  email: string,
  previousId?: string,
) {
  await page.goto('/profile')
  const link = await signInFromForm(page, inbox, email, previousId)
  return link.id
}

export async function signedInAccount(page: Page) {
  const response = await page.request.get('/api/auth/get-session')
  expect(response.ok()).toBe(true)
  const { user }: { user: { id: string; email: string; role: string } } =
    await response.json()
  return user
}
