import { error } from '@sveltejs/kit'
import { recipeStates } from '#lib/recipes/draft.ts'
import { requireRecipeActor } from '#lib/server/recipes/access.ts'
import {
  loadRecipeEditor,
  submitRecipeEditor,
} from '#lib/server/recipes/editor.ts'
import { isUuid } from '#lib/uuid.ts'
import type { Actions, PageServerLoad } from './$types'

function publishedRecipeId(id: string) {
  if (!isUuid(id)) error(404, 'Published recipe not found.')
  return id
}

export const load: PageServerLoad = ({ locals, params }) => {
  const actor = requireRecipeActor(locals.user)
  return loadRecipeEditor(
    actor,
    recipeStates.published,
    publishedRecipeId(params.id),
  )
}

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const actor = requireRecipeActor(locals.user)
    return submitRecipeEditor(
      actor,
      recipeStates.published,
      publishedRecipeId(params.id),
      await request.formData(),
    )
  },
}
