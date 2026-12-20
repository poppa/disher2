import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { adminStorageState } from './support/admin-state.ts';
import { signIn } from './support/sign-in.ts';

const runCommand = promisify(execFile);

test('bootstrap the first Admin after email sign-in', async ({ page, request }) => {
  const email = `admin-${randomUUID()}@example.test`;
  await signIn(page, request, email);
  await runCommand('npm', ['run', 'admin:bootstrap', '--', email]);

  await page.reload();
  await expect(page.getByText('Role Admin', { exact: true })).toBeVisible();
  await page.context().storageState({ path: adminStorageState });
});
