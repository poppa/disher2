import { error, fail, redirect } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin/access.ts';
import { listCategories, manageCategory, type CategoryChange } from '#lib/server/categories/manage.ts';
import { categoryTree, parentChoices } from '#lib/server/categories/tree.ts';
import { db } from '#lib/server/db/index.ts';
import type { Actions, PageServerLoad } from './$types';

const accessDenied = 'Only Admins can manage categories.';

const notices = new Map([
  ['created', 'Category added.'],
  ['updated', 'Category saved.'],
  ['deleted', 'Category deleted.']
]);

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals.user, accessDenied);
  const categories = await listCategories(db);
  const tree = categoryTree(categories);
  const selectedId = url.searchParams.get('category');
  const selected = categories.find(({ id }) => id === selectedId);
  if (selectedId && !selected) error(404, 'Category not found.');

  return {
    tree,
    selected,
    parents: parentChoices(tree, selected?.id),
    notice: notices.get(url.searchParams.get('notice') ?? '')
  };
};

function categoryDetails(form: FormData) {
  const name = form.get('name');
  const parentId = form.get('parentId');
  if (typeof name !== 'string' || typeof parentId !== 'string') return;
  return { name: name.trim(), parentId: parentId || null };
}

async function applyChange(adminId: string, change: CategoryChange) {
  const result = await manageCategory(db, adminId, change);
  const details = change.kind === 'delete' ? undefined : change.details;

  switch (result.status) {
    case 'forbidden':
      error(403, accessDenied);
    case 'not-found':
      return fail(404, { message: 'Category not found.', details });
    case 'has-children':
      return fail(409, { message: 'Move or remove the subcategories before deleting this category.', details });
    case 'parent-not-found':
      return fail(400, { message: 'The selected parent category could not be found.', details });
    case 'invalid-parent':
      return fail(400, { message: 'Choose a parent outside this category and its subcategories.', details });
    case 'created':
    case 'updated':
      redirect(303, `/admin/categories?${new URLSearchParams({ category: result.id, notice: result.status })}`);
    case 'deleted':
      redirect(303, '/admin/categories?notice=deleted');
  }
}

export const actions: Actions = {
  create: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied);
    const details = categoryDetails(await request.formData());
    if (!details?.name) return fail(400, { message: 'Enter a category name.', details });
    return applyChange(admin.id, { kind: 'create', details });
  },
  update: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied);
    const form = await request.formData();
    const id = form.get('id');
    const details = categoryDetails(form);
    if (typeof id !== 'string' || !id) return fail(400, { message: 'Choose a category to edit.', details });
    if (!details?.name) return fail(400, { message: 'Enter a category name.', details });
    return applyChange(admin.id, { kind: 'update', id, details });
  },
  delete: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user, accessDenied);
    const id = (await request.formData()).get('id');
    if (typeof id !== 'string' || !id) return fail(400, { message: 'Choose a category to delete.' });
    return applyChange(admin.id, { kind: 'delete', id });
  }
};
