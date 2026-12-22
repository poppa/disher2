import { error, fail, redirect } from '@sveltejs/kit'
import { requireAdmin } from '#lib/server/admin/access.ts'
import {
  listCategories,
  manageCategory,
  type CategoryChange,
  type CategoryDetails,
} from '#lib/server/categories/manage.ts'
import { categoryChoices, categoryTree } from '#lib/server/categories/tree.ts'
import { db } from '#lib/server/db/index.ts'
import type { Actions, PageServerLoad } from './$types'

const accessDenied = 'Only Admins can manage categories.'

const notices = new Map([
  ['created', 'Category added.'],
  ['updated', 'Category saved.'],
  ['deleted', 'Category deleted.'],
])

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals.user, accessDenied)
  const categories = await listCategories(db)
  const tree = categoryTree(categories)
  const selectedId = url.searchParams.get('category')
  const selected = categories.find(({ id }) => id === selectedId)
  if (selectedId && !selected) error(404, 'Category not found.')

  return {
    tree,
    selected,
    parents: categoryChoices(tree, selected?.id),
    notice: notices.get(url.searchParams.get('notice') ?? ''),
  }
}

function categoryDetails(form: FormData) {
  const name = form.get('name')
  const parentId = form.get('parentId')
  if (typeof name !== 'string' || typeof parentId !== 'string') return
  return { name: name.trim(), parentId: parentId || null }
}

function expectedDetails(form: FormData) {
  const name = form.get('expectedName')
  const parentId = form.get('expectedParentId')
  if (typeof name !== 'string' || typeof parentId !== 'string') return
  return { name, parentId: parentId || null }
}

function categoryFailure(
  status: number,
  message: string,
  details?: CategoryDetails,
) {
  return fail(status, { message, details })
}

async function applyChange(adminId: string, change: CategoryChange) {
  const result = await manageCategory(db, adminId, change)
  const details = change.kind === 'delete' ? undefined : change.details

  switch (result.status) {
    case 'forbidden':
      return error(403, accessDenied)
    case 'not-found':
      return categoryFailure(404, 'Category not found.', details)
    case 'stale':
      return categoryFailure(
        409,
        'This category changed. Review the current values before trying again.',
      )
    case 'has-subcategories':
      return categoryFailure(
        409,
        'Move or remove the subcategories before deleting this category.',
        details,
      )
    case 'has-recipes':
      return categoryFailure(
        409,
        'Move the assigned recipes before deleting this category.',
        details,
      )
    case 'parent-not-found':
      return categoryFailure(
        400,
        'The selected parent category could not be found.',
        details,
      )
    case 'invalid-parent':
      return categoryFailure(
        400,
        'Choose a parent outside this category and its subcategories.',
        details,
      )
    case 'created':
    case 'updated':
      return redirect(
        303,
        `/admin/categories?${new URLSearchParams({ category: result.id, notice: result.status })}`,
      )
    case 'deleted':
      return redirect(303, '/admin/categories?notice=deleted')
  }
}

export const actions: Actions = {
  create: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied)
    const details = categoryDetails(await request.formData())
    if (!details?.name)
      return categoryFailure(400, 'Enter a category name.', details)
    return applyChange(admin.id, { kind: 'create', details })
  },
  update: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied)
    const form = await request.formData()
    const id = form.get('id')
    const details = categoryDetails(form)
    const expected = expectedDetails(form)
    if (typeof id !== 'string' || !id || !expected) {
      return categoryFailure(
        400,
        'Open the category before editing it.',
        details,
      )
    }
    if (!details?.name)
      return categoryFailure(400, 'Enter a category name.', details)
    return applyChange(admin.id, { kind: 'update', id, expected, details })
  },
  delete: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied)
    const form = await request.formData()
    const id = form.get('id')
    const expected = expectedDetails(form)
    if (typeof id !== 'string' || !id || !expected)
      return categoryFailure(400, 'Open the category before deleting it.')
    return applyChange(admin.id, { kind: 'delete', id, expected })
  },
}
