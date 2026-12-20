import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { readSignInLink, requestSignInLink, signedInAccount } from './support/sign-in.ts';

const runCommand = promisify(execFile);

async function signIn(page: Page, inbox: APIRequestContext, email: string, previousMessage?: string) {
  await page.goto('/');
  await requestSignInLink(page, email);
  const link = await readSignInLink(inbox, email, previousMessage);
  await page.goto(link.url);
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
  return link.id;
}

test('the first Admin can assign roles that persist across sign-ins', async ({ page, browser, request }) => {
  const firstEmail = `admin-${randomUUID()}@example.test`;
  const memberEmail = `member-${randomUUID()}@example.test`;
  await signIn(page, request, firstEmail);
  await runCommand('npm', ['run', 'admin:bootstrap', '--', firstEmail]);

  await page.reload();
  await page.getByRole('link', { name: 'Manage account roles' }).click();
  await expect(page.getByRole('heading', { name: 'Manage account roles' })).toBeVisible();

  const memberContext = await browser.newContext();
  try {
    const memberPage = await memberContext.newPage();
    const firstMessage = await signIn(memberPage, request, memberEmail);
    const member = await signedInAccount(memberPage);
    expect(member.role).toBe('user');
    await expect(runCommand('npm', ['run', 'admin:bootstrap', '--', memberEmail])).rejects.toThrow(
      'An Admin already exists.'
    );

    const restrictedPage = await memberPage.goto('/admin/accounts');
    expect(restrictedPage?.status()).toBe(403);
    const deniedAssignment = await memberPage.request.post('/admin/accounts?/assignRole', {
      headers: { origin: new URL(memberPage.url()).origin },
      form: { accountId: member.id, role: 'admin' }
    });
    expect(deniedAssignment.status()).toBe(403);
    expect(await deniedAssignment.text()).toContain('Only Admins can manage account roles.');
    expect((await signedInAccount(memberPage)).role).toBe('user');

    await page.getByRole('textbox', { name: 'Account email' }).fill(memberEmail);
    await page.getByRole('button', { name: 'Find account' }).click();
    await expect(page.getByText(memberEmail, { exact: true })).toBeVisible();

    await page.getByLabel('Role', { exact: true }).selectOption('editor');
    await page.getByRole('button', { name: 'Assign role' }).click();
    await expect(page.getByRole('status')).toContainText('Editor');

    await memberPage.goto('/');
    await memberPage.getByRole('button', { name: 'Sign out' }).click();
    await expect(memberPage.getByRole('heading', { name: 'Sign in to Disher' })).toBeVisible();
    await signIn(memberPage, request, memberEmail, firstMessage);
    expect((await signedInAccount(memberPage)).role).toBe('editor');

    await page.getByLabel('Role', { exact: true }).selectOption('admin');
    await page.getByRole('button', { name: 'Assign role' }).click();
    await expect(page.getByRole('status')).toContainText('Admin');

    await memberPage.reload();
    await memberPage.getByRole('link', { name: 'Manage account roles' }).click();
    await expect(memberPage.getByRole('heading', { name: 'Manage account roles' })).toBeVisible();
  } finally {
    await memberContext.close();
  }
});
