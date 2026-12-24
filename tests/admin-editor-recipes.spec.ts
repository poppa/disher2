import { randomUUID } from 'node:crypto'
import { expect, test as base, type Page } from '@playwright/test'
import { documentStart } from './support/navigation.ts'
import { addCategory } from './support/categories.ts'
import {
  addRecipeTag,
  openRecipeGallery,
  promoteRecipe,
  publishRecipe,
  uploadRecipeImage,
} from './support/recipes.ts'
import { signIn } from './support/sign-in.ts'

const test = base.extend<{ accounts: { owner: Page; editor: Page } }>({
  accounts: async ({ page, browser, request }, use) => {
    const ownerContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    })
    const editorContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    })
    try {
      const owner = await ownerContext.newPage()
      const editor = await editorContext.newPage()
      const editorEmail = `editor-${randomUUID()}@example.test`
      await signIn(owner, request, `owner-${randomUUID()}@example.test`)
      await signIn(editor, request, editorEmail)

      await page.goto('/admin/accounts')
      await page
        .getByRole('textbox', { name: 'Account email' })
        .fill(editorEmail)
      await page.getByRole('button', { name: 'Find account' }).click()
      await page.getByLabel('Role', { exact: true }).selectOption('editor')
      await page.getByRole('button', { name: 'Assign role' }).click()
      await expect(page.getByRole('status')).toContainText('Editor')
      await editor.reload()
      await expect(
        editor.getByText('Role Editor', { exact: true }),
      ).toBeVisible()

      await use({ owner, editor })
    } finally {
      await editorContext.close()
      await ownerContext.close()
    }
  },
})

async function readRecipeSubmission(page: Page) {
  const fields = await page
    .locator('form')
    .evaluate((form) =>
      [...new FormData(form as HTMLFormElement)].map(([name, value]) => [
        name,
        String(value),
      ]),
    )
  return new URLSearchParams(fields)
}

test('Editors and Admins share promotions while owners control publication', async ({
  page,
  accounts,
}) => {
  const { owner, editor } = accounts
  const category = 'Editorial selections'
  await addCategory(page, category)
  const url = await publishRecipe(owner, 'Editor selection soup', category)
  const headers = { origin: new URL(url).origin }
  await expect(owner.getByLabel('Promotion priority')).toHaveCount(0)
  const save = { intent: 'save-promotion', priority: '25' }
  expect(
    (await owner.request.post(url, { headers, form: save })).status(),
  ).toBe(403)
  await owner.getByRole('link', { name: 'Edit recipe' }).click()
  await owner.getByLabel('Description').fill('A revised soup.')

  await editor.goto(url)
  const promotionStart = await documentStart(editor)
  await promoteRecipe(editor, '25')
  expect(await documentStart(editor)).toBe(promotionStart)
  await owner.getByRole('button', { name: 'Save changes' }).click()
  await expect(owner.getByText('A revised soup.')).toBeVisible()
  await expect(owner.getByLabel('Promotion priority')).toHaveCount(0)
  const remove = { intent: 'remove-promotion' }
  expect(
    (await owner.request.post(url, { headers, form: remove })).status(),
  ).toBe(403)

  const invalid = await editor.request.post(url, {
    headers,
    form: { ...save, priority: '1.5' },
  })
  expect(invalid.status()).toBe(400)
  await page.goto(url)
  await expect(page.getByLabel('Promotion priority')).toHaveValue('25')
  await page.getByLabel('Promotion priority').fill('60')
  await page.getByRole('button', { name: 'Update priority' }).click()
  await expect(page.getByRole('status')).toHaveText('Priority updated.')
  await editor.reload()
  await expect(editor.getByLabel('Promotion priority')).toHaveValue('60')
  await editor.getByRole('button', { name: 'Remove promotion' }).click()
  await expect(
    editor.getByRole('button', { name: 'Promote recipe' }),
  ).toBeVisible()

  await owner.getByRole('link', { name: 'Edit recipe' }).click()
  await owner.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(owner.getByRole('status')).toHaveText('Recipe unpublished.')
  expect(
    (await editor.request.post(url, { headers, form: save })).status(),
  ).toBe(404)

  const ownRecipe = await publishRecipe(
    editor,
    'Editor selection salad',
    category,
  )
  await promoteRecipe(editor)
  await page.goto(ownRecipe)
  await page.getByRole('button', { name: 'Remove promotion' }).click()
  await expect(
    page.getByRole('button', { name: 'Promote recipe' }),
  ).toBeVisible()
})

test('an Editor’s valid correction goes live at the original recipe link', async ({
  page,
  accounts,
}) => {
  const { owner, editor } = accounts
  await addCategory(page, 'Editor corrections')
  const publicUrl = await publishRecipe(
    owner,
    'Sliced orchard pears',
    'Editor corrections',
  )

  await editor.goto(publicUrl)
  const edit = editor.getByRole('link', { name: 'Edit recipe' })
  await expect(edit).toBeVisible()
  await edit.click()
  await editor
    .getByRole('textbox', { name: 'Recipe title' })
    .fill('Orchard pears for two')
  await editor
    .getByRole('textbox', { name: 'Step 1 instructions' })
    .fill('Remove the cores and slice the pears.')
  await editor.getByLabel('Annotation (optional)').fill('firm but ripe')
  await addRecipeTag(editor, 'Orchard fruit')
  await expect(
    editor.getByRole('button', { name: 'Unpublish recipe' }),
  ).toHaveCount(0)
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(editor).toHaveURL(publicUrl)

  await owner.reload()
  await expect(
    owner.getByRole('heading', { name: 'Orchard pears for two' }),
  ).toBeVisible()
  await expect(
    owner.getByText('Remove the cores and slice the pears.'),
  ).toBeVisible()
  await expect(
    owner.getByText('2 Pears (firm but ripe)', { exact: true }),
  ).toBeVisible()
  await expect(
    owner.getByRole('link', { name: 'Orchard fruit', exact: true }),
  ).toBeVisible()

  await editor.getByRole('link', { name: 'Edit recipe' }).click()
  await editor
    .getByRole('textbox', { name: 'Recipe title' })
    .fill('Incomplete correction')
  await editor.getByRole('button', { name: 'Remove step' }).click()
  await editor.getByRole('button', { name: 'Save changes' }).click()
  const steps = editor.getByRole('region', { name: 'Preparation steps' })
  await expect(steps.getByRole('alert')).toBeInViewport()
  await expect(steps.getByRole('alert')).toHaveText(
    'Add at least one preparation step.',
  )
  await owner.reload()
  await expect(
    owner.getByRole('heading', { name: 'Orchard pears for two' }),
  ).toBeVisible()
  await expect(
    owner.getByText('Remove the cores and slice the pears.'),
  ).toBeVisible()

  await owner.getByRole('link', { name: 'Edit recipe' }).click()
  await owner.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(owner.getByRole('status')).toHaveText('Recipe unpublished.')
  expect((await editor.goto(publicUrl))?.status()).toBe(404)
  await owner.getByRole('button', { name: 'Publish recipe' }).click()
  await expect(owner).toHaveURL(publicUrl)
  expect((await editor.reload())?.status()).toBe(200)
  await expect(
    editor.getByRole('heading', { name: 'Orchard pears for two' }),
  ).toBeVisible()
})

test('publication actions and private drafts remain restricted to the recipe owner and Admins', async ({
  page,
  accounts,
}) => {
  const { owner, editor } = accounts
  await addCategory(page, 'Editor access boundaries')
  const publicUrl = await publishRecipe(
    owner,
    'Private orchard notes',
    'Editor access boundaries',
  )

  await editor.goto(publicUrl)
  await editor.getByRole('link', { name: 'Edit recipe' }).click()
  await expect(
    editor.getByRole('textbox', { name: 'Recipe title' }),
  ).toHaveValue('Private orchard notes')
  const editUrl = editor.url()
  const revision = await editor.locator('input[name=revision]').inputValue()
  const origin = new URL(publicUrl).origin
  const deniedUnpublish = await editor.request.post(editUrl, {
    headers: { origin },
    form: { intent: 'unpublish', revision },
  })
  expect(deniedUnpublish.status()).toBe(404)

  await owner.getByRole('link', { name: 'Edit recipe' }).click()
  await owner.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(owner.getByRole('status')).toHaveText('Recipe unpublished.')
  const draftUrl = owner.url()
  const draftSubmission = await readRecipeSubmission(owner)
  draftSubmission.set('title', 'Changes from another account')
  expect((await editor.goto(draftUrl))?.status()).toBe(404)
  expect((await editor.goto(editUrl))?.status()).toBe(404)

  const headers = {
    origin,
    'content-type': 'application/x-www-form-urlencoded',
  }
  const deniedEdit = await editor.request.post(editUrl, {
    headers,
    data: draftSubmission.toString(),
  })
  expect(deniedEdit.status()).toBe(404)
  const deniedDraftSave = await editor.request.post(draftUrl, {
    headers,
    data: draftSubmission.toString(),
  })
  expect(deniedDraftSave.status()).toBe(404)

  draftSubmission.set('intent', 'publish')
  const deniedPublication = await editor.request.post(draftUrl, {
    headers,
    data: draftSubmission.toString(),
  })
  expect(deniedPublication.status()).toBe(404)
  draftSubmission.set('intent', 'delete-draft')
  const deniedDeletion = await editor.request.post(draftUrl, {
    headers,
    data: draftSubmission.toString(),
  })
  expect(deniedDeletion.status()).toBe(404)

  await editor.goto('/recipes/drafts')
  await expect(
    editor.getByRole('link', { name: 'Private orchard notes' }),
  ).toHaveCount(0)
  expect((await editor.goto(publicUrl))?.status()).toBe(404)
  await owner.reload()
  await expect(
    owner.getByRole('textbox', { name: 'Recipe title' }),
  ).toHaveValue('Private orchard notes')
  await expect(
    owner.getByRole('button', { name: 'Publish recipe' }),
  ).toBeVisible()
})

test('an Editor can manage their own recipe through publication and deletion', async ({
  page,
  accounts,
}) => {
  const { owner: otherUser, editor } = accounts
  await addCategory(page, 'Editor contributions')
  const publicUrl = await publishRecipe(
    editor,
    'Editor’s orchard salad',
    'Editor contributions',
  )

  await otherUser.goto(publicUrl)
  await expect(
    otherUser.getByRole('link', { name: 'Edit recipe' }),
  ).toHaveCount(0)
  await editor.getByRole('link', { name: 'Edit recipe' }).click()
  await expect(
    editor.getByRole('textbox', { name: 'Recipe title' }),
  ).toHaveValue('Editor’s orchard salad')
  const submitted = await readRecipeSubmission(editor)
  submitted.set('title', 'Changes from another account')
  const deniedSave = await otherUser.request.post(editor.url(), {
    headers: {
      origin: new URL(publicUrl).origin,
      'content-type': 'application/x-www-form-urlencoded',
    },
    data: submitted.toString(),
  })
  expect(deniedSave.status()).toBe(404)

  await editor.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(editor.getByRole('status')).toHaveText('Recipe unpublished.')
  await editor.getByText('Delete draft', { exact: true }).click()
  await editor.getByRole('button', { name: 'Delete draft permanently' }).click()
  await expect(editor.getByRole('status')).toHaveText('Draft deleted.')
  expect((await editor.goto(publicUrl))?.status()).toBe(404)
})

test('Editors can manage a published gallery and lose access when the owner unpublishes', async ({
  page,
  accounts,
}) => {
  const { owner, editor } = accounts
  const category = 'Editor galleries'
  await addCategory(page, category)
  const publicUrl = await publishRecipe(owner, 'Edited gallery pears', category)
  await editor.goto(publicUrl)
  await editor.getByRole('link', { name: 'Edit recipe' }).click()
  await expect(
    editor.getByRole('textbox', { name: 'Recipe slug' }),
  ).toHaveCount(0)
  await openRecipeGallery(editor)
  await uploadRecipeImage(editor, 'Pears from the Editor', 'orange')
  const galleryUrl = editor.url()
  const thumbnail = await editor
    .getByRole('img', { name: 'Pears from the Editor' })
    .getAttribute('src')
  if (!thumbnail) throw new Error('Missing Editor gallery thumbnail.')

  await owner.reload()
  const publishedGallery = owner.getByRole('region', { name: 'Recipe gallery' })
  await expect(
    publishedGallery.getByRole('img', { name: 'Pears from the Editor' }),
  ).toBeVisible()
  await expect(publishedGallery.getByRole('list')).toHaveCount(0)
  await expect(publishedGallery.getByRole('button')).toHaveCount(0)
  await expect(publishedGallery.getByRole('link')).toHaveCount(0)
  await owner.getByRole('link', { name: 'Edit recipe' }).click()
  await owner.getByRole('button', { name: 'Unpublish recipe' }).click()
  await expect(owner.getByRole('status')).toHaveText('Recipe unpublished.')
  expect((await editor.goto(galleryUrl))?.status()).toBe(404)
  expect((await editor.request.get(thumbnail)).status()).toBe(404)
  expect((await owner.request.get(thumbnail)).status()).toBe(200)
  expect((await page.goto(galleryUrl))?.status()).toBe(200)
})
