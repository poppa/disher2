import { error } from '@sveltejs/kit'
import { recipeStates } from '#lib/recipes/draft.ts'
import { requireRecipeActor } from '#lib/server/recipes/access.ts'
import {
  loadRecipeEditor,
  submitRecipeEditor,
} from '#lib/server/recipes/editor.ts'
import { isUuid } from '#lib/uuid.ts'
import type { Actions, PageServerLoad } from './$types'

function existingDraftId(id: string) {
  if (id === 'new') return null
  if (!isUuid(id)) error(404, 'Draft not found.')
  return id
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const actor = requireRecipeActor(locals.user)
  const id = existingDraftId(params.id)
  const editor = await loadRecipeEditor(actor, recipeStates.draft, id)
  if (!id) return editor
  const notice = url.searchParams.has('unpublished')
    ? 'Recipe unpublished.'
    : url.searchParams.has('saved')
      ? 'Draft saved.'
      : undefined
  return { ...editor, notice }
}

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const actor = requireRecipeActor(locals.user)
    const id = existingDraftId(params.id)
    return submitRecipeEditor(
      actor,
      recipeStates.draft,
      id,
      await request.formData(),
    )
  },
}
