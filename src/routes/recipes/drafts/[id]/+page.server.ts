import { error, fail, redirect } from '@sveltejs/kit';
import { emptyDraft, initialDraftRevision, readDraftForm, validateDraft, type DraftForm } from '#lib/recipes/draft.ts';
import { db } from '#lib/server/db/index.ts';
import { requireSignedInUserId } from '#lib/server/recipes/access.ts';
import { readDraft, saveDraft } from '#lib/server/recipes/drafts.ts';
import type { Actions, PageServerLoad } from './$types';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
const maxRevision = 2_147_483_647;

function existingDraftId(id: string) {
  if (id === 'new') return null;
  if (!uuid.test(id)) error(404, 'Draft not found.');
  return id;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const ownerId = requireSignedInUserId(locals.user);
  const id = existingDraftId(params.id);
  if (!id) return { id, values: emptyDraft, revision: null, saved: false };

  const draft = await readDraft(db, ownerId, id);
  if (!draft) error(404, 'Draft not found.');
  return { id, ...draft, saved: url.searchParams.has('saved') };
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

    const result = validateDraft(values);
    if (!result.ok) return draftFailure(400, result.message, values, revision);

    const saved = await saveDraft(db, ownerId, result.draft, id && revision !== null ? { id, revision } : undefined);
    if (saved.status === 'missing') error(404, 'Draft not found.');
    if (saved.status === 'stale') {
      return draftFailure(409, 'This draft has changed. Load the latest draft to continue editing.', values, revision);
    }
    redirect(303, `/recipes/drafts/${saved.id}?saved`);
  }
};
