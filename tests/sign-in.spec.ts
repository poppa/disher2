import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { readSignInLink, requestSignInLink, signedInAccount } from './support/sign-in.ts';

test('a Visitor signs up by email and returns to the same User account', async ({ page, browser, request }) => {
  const email = `disher-${randomUUID()}@example.test`;
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/profile');
  await requestSignInLink(page, email);
  const firstMessage = await readSignInLink(request, email);
  await page.goto(firstMessage.url);
  await expect(page).toHaveURL('/profile');
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  const firstAccount = await signedInAccount(page);
  expect(firstAccount).toMatchObject({ email, role: 'user' });

  await page.getByRole('link', { name: 'Disher', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Your account' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();

  const returningContext = await browser.newContext();
  try {
    const returningPage = await returningContext.newPage();
    await returningPage.goto(firstMessage.url);
    await expect(returningPage).toHaveURL(/\/profile\?error=/);
    await expect(returningPage.getByRole('alert')).toContainText('This link is no longer available.');
    await requestSignInLink(returningPage, email);
    const newMessage = await readSignInLink(request, email, firstMessage.id);
    await returningPage.goto(newMessage.url);
    await expect(returningPage).toHaveURL('/profile');
    expect(await signedInAccount(returningPage)).toEqual(firstAccount);
  } finally {
    await returningContext.close();
  }
});
