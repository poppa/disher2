import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import { expect, test } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { signIn, signedInAccount } from './support/sign-in.ts'

const runCommand = promisify(execFile)

test('an Admin can assign roles that persist across sign-ins', async ({
  page,
  browser,
  request,
}) => {
  const memberEmail = `member-${randomUUID()}@example.test`
  await page.goto('/profile')
  const firstAdmin = await signedInAccount(page)
  await expect(page.getByText('Role Admin', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Manage account roles' }).click()
  await expect(
    page.getByRole('heading', { name: 'Manage account roles' }),
  ).toBeVisible()

  const memberContext = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  })
  try {
    const memberPage = await memberContext.newPage()
    const firstMessage = await signIn(memberPage, request, memberEmail)
    await expect(
      memberPage.getByText('Role User', { exact: true }),
    ).toBeVisible()
    await expect(
      runCommand('npm', ['run', 'admin:bootstrap', '--', memberEmail]),
    ).rejects.toThrow('An Admin already exists.')

    const restrictedPage = await memberPage.goto('/admin/accounts')
    expect(restrictedPage?.status()).toBe(403)
    const deniedAssignment = await memberPage.request.post(
      '/admin/accounts?/assignRole',
      {
        headers: { origin: new URL(memberPage.url()).origin },
        form: { accountId: firstAdmin.id, role: 'editor' },
      },
    )
    expect(deniedAssignment.status()).toBe(403)
    expect(await deniedAssignment.text()).toContain(
      'Only Admins can manage account roles.',
    )
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Manage account roles' }),
    ).toBeVisible()

    const accountStart = await documentStart(page)
    await page.getByRole('textbox', { name: 'Account email' }).fill(memberEmail)
    await page.getByRole('button', { name: 'Find account' }).click()
    await expect(page.getByText(memberEmail, { exact: true })).toBeVisible()

    await page.getByLabel('Role', { exact: true }).selectOption('editor')
    await page.getByRole('button', { name: 'Assign role' }).click()
    await expect(page.getByRole('status')).toContainText('Editor')
    expect(await documentStart(page)).toBe(accountStart)
    await expect(page.getByLabel('Role', { exact: true })).toHaveValue('editor')

    await memberPage.goto('/profile')
    await memberPage.getByRole('button', { name: 'Sign out' }).click()
    await expect(memberPage).toHaveURL('/')
    const editorMessage = await signIn(
      memberPage,
      request,
      memberEmail,
      firstMessage,
    )
    await expect(
      memberPage.getByText('Role Editor', { exact: true }),
    ).toBeVisible()

    await page.getByLabel('Role', { exact: true }).selectOption('admin')
    await page.getByRole('button', { name: 'Assign role' }).click()
    await expect(page.getByRole('status')).toContainText('Admin')

    await memberPage.getByRole('button', { name: 'Sign out' }).click()
    await expect(memberPage).toHaveURL('/')
    await signIn(memberPage, request, memberEmail, editorMessage)
    await expect(
      memberPage.getByText('Role Admin', { exact: true }),
    ).toBeVisible()
    await memberPage.getByRole('link', { name: 'Manage account roles' }).click()
    await expect(
      memberPage.getByRole('heading', { name: 'Manage account roles' }),
    ).toBeVisible()
  } finally {
    await memberContext.close()
  }
})
