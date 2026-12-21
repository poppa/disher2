import { error, fail, redirect } from '@sveltejs/kit';
import { emptyDraft, initialDraftRevision, invalidCategoryMessage, readDraftForm, validateDraft, type DraftForm } from '#lib/recipes/draft.ts';
import { validatePublication } from '#lib/recipes/publication.ts';
import { listCategories } from '#lib/server/categories/manage.ts';
import { categoryChoices, categoryTree } from '#lib/server/categories/tree.ts';
import { db } from '#lib/server/db/index.ts';
import { requireSignedInUserId } from '#lib/server/recipes/access.ts';
import { readDraft, saveOrPublishDraft } from '#lib/server/recipes/drafts.ts';
import { isUuid } from '#lib/uuid.ts';
import type { Actions, PageServerLoad } from './$types';

const maxRevision = 2_147_483_647;

function existingDraftId(id: string) {
  if (id === 'new') return null;
  if (!isUuid(id)) error(404, 'Draft not found.');
  return id;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const ownerId = requireSignedInUserId(locals.user);
  const id = existingDraftId(params.id);
  const draft = id ? await readDraft(db, ownerId, id) : { values: emptyDraft, revision: null };
  if (!draft) error(404, 'Draft not found.');
  const categories = categoryChoices(categoryTree(await listCategories(db)));
  return { id, ...draft, categories, saved: Boolean(id) && url.searchParams.has('saved') };
};

function draftFailure(status: number, message: string, values: DraftForm, revision: number | null) {
  return fail(status, { message, values, revision, stale: status === 409 });
}

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const ownerId = requireSignedInUserId(locals.user);
    const id = existingDraftId(params.id);
    const form = await request.formData();
    const values = readDraftForm(form);
    const revision = id ? Number(form.get('revision')) : null;
    if (revision !== null && (!Number.isInteger(revision) || revision < initialDraftRevision || revision > maxRevision)) {
      return draftFailure(409, 'Open the draft again before saving.', values, null);
    }

    const publish = form.get('intent') === 'publish';
    const existing = id && revision !== null ? { id, revision, publish } : undefined;
    if (publish && !existing) return draftFailure(400, 'Save this draft before publishing.', values, revision);

    const result = publish ? validatePublication(values) : validateDraft(values);
    if (!result.ok) return draftFailure(400, result.message, values, revision);

    const saved = await saveOrPublishDraft(db, ownerId, result.draft, existing);
    if (saved.status === 'missing') error(404, 'Draft not found.');
    if (saved.status === 'stale') {
      return draftFailure(409, 'This draft has changed. Load the latest draft to continue editing.', values, revision);
    }
    if (saved.status === 'category-not-found') {
      return draftFailure(400, invalidCategoryMessage, { ...values, categoryId: '' }, revision);
    }
    if (publish) redirect(303, `/recipes/${saved.id}`);
    redirect(303, `/recipes/drafts/${saved.id}?saved`);
  }
};
