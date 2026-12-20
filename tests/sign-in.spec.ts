import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { readSignInLink, requestSignInLink, signedInAccount } from './support/sign-in.ts';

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
