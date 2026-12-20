import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const mailpitOrigin = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025';
const inboxWaitMs = 10_000;

async function requestSignInLink(page: Page, email: string) {
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByRole('button', { name: 'Send sign-in link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Mailpit inbox' })).toHaveAttribute(
    'href',
    new URL(mailpitOrigin).origin
  );
}

async function readSignInLink(request: APIRequestContext, email: string, previousId?: string) {
  const search = new URL('/api/v1/search', mailpitOrigin);
  search.searchParams.set('query', `to:${email}`);

  const latestMessageId = async () => {
    const response = await request.get(search.href);
    expect(response.ok()).toBe(true);
    const { messages }: { messages: { ID: string }[] | null } = await response.json();
    return messages?.find(({ ID }) => ID !== previousId)?.ID;
  };

  await expect.poll(latestMessageId, { timeout: inboxWaitMs }).toBeDefined();
  const id = await latestMessageId();
  const response = await request.get(new URL(`/api/v1/message/${id}`, mailpitOrigin).href);
  expect(response.ok()).toBe(true);
  const { Text }: { Text: string } = await response.json();
  const url = Text.split(/\s+/).find((word) => URL.canParse(word) && new URL(word).protocol === 'http:');
  if (!id || !url) throw new Error('Mailpit did not receive a sign-in link.');
  return { id, url };
}

async function signedInAccount(page: Page) {
  const response = await page.request.get('/api/auth/get-session');
  expect(response.ok()).toBe(true);
  const { user }: { user: { id: string; email: string; role: string } } = await response.json();
  return user;
}

test('a Visitor signs up by email and returns to the same User account', async ({ page, browser, request }) => {
  const email = `disher-${randomUUID()}@example.test`;
  await page.goto('/');
  await requestSignInLink(page, email);

  const firstLink = await readSignInLink(request, email);
  await page.goto(firstLink.url);
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  const firstAccount = await signedInAccount(page);
  expect(firstAccount).toMatchObject({ email, role: 'user' });

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to Disher' })).toBeVisible();

  const returningContext = await browser.newContext();
  try {
    const returningPage = await returningContext.newPage();
    await returningPage.goto('/');
    await requestSignInLink(returningPage, email);
    const secondLink = await readSignInLink(request, email, firstLink.id);
    await returningPage.goto(secondLink.url);
    await expect(returningPage.getByRole('heading', { name: 'Your account' })).toBeVisible();
    expect(await signedInAccount(returningPage)).toEqual(firstAccount);
  } finally {
    await returningContext.close();
  }
});
