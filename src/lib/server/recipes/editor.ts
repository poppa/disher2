import { error, fail, redirect } from '@sveltejs/kit'
import {
  emptyRecipeForm,
  initialRecipeRevision,
  invalidCategoryMessage,
  readRecipeForm,
  recipeEditorIntents,
  recipeStates,
  type RecipeForm,
  type RecipeIssue,
  type RecipeState,
} from '#lib/recipes/draft.ts'
import { publicRecipeHref, recipeEditorHref } from '#lib/recipes/links.ts'
import { validateRecipeSave } from '#lib/recipes/publication.ts'
import { invalidRecipeSlugMessage, isRecipeSlug } from '#lib/recipes/slugs.ts'
import { listCategories } from '../categories/manage.ts'
import { categoryChoices, categoryTree } from '../categories/tree.ts'
import { db } from '../db/index.ts'
import type { RecipeActor } from './access.ts'
import {
  deleteDraft,
  readRecipeForEditing,
  saveRecipe,
  unpublishRecipe,
} from './manage.ts'

const maxRevision = 2_147_483_647

function notFound(state: RecipeState): never {
  error(
    404,
    state === recipeStates.draft
      ? 'Draft not found.'
      : 'Published recipe not found.',
  )
}

export async function loadRecipeEditor(
  actor: RecipeActor,
  state: RecipeState,
  id: string | null,
) {
  const recipe = id
    ? await readRecipeForEditing(db, actor, id, state)
    : {
        values: emptyRecipeForm,
        revision: null,
        canManageRecipe: true,
        slug: null,
      }
  if (!recipe) notFound(state)
  const categories = categoryChoices(categoryTree(await listCategories(db)))
  return { id, state, editorId: actor.id, ...recipe, categories }
}

function editorFailure(
  status: number,
  { message, section }: RecipeIssue,
  values: RecipeForm,
  revision: number | null,
) {
  return fail(status, {
    message,
    values,
    revision,
    section,
    stale: status === 409,
  })
}

function recipeWriteFailure(
  status: 'missing' | 'stale' | 'category-not-found',
  state: RecipeState,
  values: RecipeForm,
  revision: number | null,
) {
  if (status === 'missing') notFound(state)
  if (status === 'category-not-found') {
    return editorFailure(
      400,
      { message: invalidCategoryMessage, section: 'details' },
      { ...values, categoryId: '' },
      revision,
    )
  }
  const subject = state === recipeStates.draft ? 'draft' : 'recipe'
  return editorFailure(
    409,
    {
      message: `This ${subject} has changed. Load the latest ${subject} to continue editing.`,
    },
    values,
    revision,
  )
}

export async function submitRecipeEditor(
  actor: RecipeActor,
  state: RecipeState,
  id: string | null,
  form: FormData,
) {
  const values = readRecipeForm(form)
  const revision = id ? Number(form.get('revision')) : null
  if (
    revision !== null &&
    (!Number.isInteger(revision) ||
      revision < initialRecipeRevision ||
      revision > maxRevision)
  ) {
    return editorFailure(
      409,
      { message: 'Open the recipe again before saving.' },
      values,
      null,
    )
  }

  const intent = form.get('intent')
  const version = id && revision !== null ? { id, state, revision } : undefined
  if (
    intent === recipeEditorIntents.unpublish ||
    intent === recipeEditorIntents.deleteDraft
  ) {
    const unpublish = intent === recipeEditorIntents.unpublish
    const requiredState = unpublish
      ? recipeStates.published
      : recipeStates.draft
    if (!version || state !== requiredState) {
      const message = unpublish
        ? 'This recipe is not published.'
        : 'Only saved drafts can be deleted.'
      return editorFailure(400, { message }, values, revision)
    }

    const changed = unpublish
      ? await unpublishRecipe(db, actor, version)
      : await deleteDraft(db, actor, version)
    if (changed.status !== 'changed')
      return recipeWriteFailure(changed.status, state, values, revision)
    redirect(
      303,
      unpublish
        ? `${recipeEditorHref(version.id, recipeStates.draft)}?unpublished`
        : '/recipes/drafts?deleted',
    )
  }

  if (
    intent !== null &&
    (intent !== recipeEditorIntents.publish || state !== recipeStates.draft)
  ) {
    return editorFailure(
      400,
      { message: 'This action is unavailable for this recipe.' },
      values,
      revision,
    )
  }
  const nextState =
    intent === recipeEditorIntents.publish ? recipeStates.published : state
  if (nextState === recipeStates.published && !version) {
    return editorFailure(
      400,
      { message: 'Save this draft before publishing.' },
      values,
      revision,
    )
  }

  const result = validateRecipeSave(values, nextState)
  if (!result.ok) return editorFailure(400, result, values, revision)

  const customSlug = values.customSlug?.trim()
  if (customSlug && !isRecipeSlug(customSlug))
    return editorFailure(
      400,
      { message: invalidRecipeSlugMessage, section: 'details' },
      values,
      revision,
    )
  const saved = await saveRecipe(
    db,
    actor,
    result.recipe,
    version ? { version, nextState } : undefined,
    customSlug,
  )
  if (saved.status === 'slug-forbidden')
    error(403, 'Only the recipe owner and Admins can change its slug.')
  if (saved.status === 'slug-taken') {
    return editorFailure(
      400,
      {
        message: 'This recipe slug is already reserved. Choose another slug.',
        section: 'details',
      },
      values,
      revision,
    )
  }
  if (saved.status !== 'saved')
    return recipeWriteFailure(saved.status, state, values, revision)
  if (saved.slug && nextState === recipeStates.published)
    redirect(303, publicRecipeHref(saved.slug))
  redirect(303, `${recipeEditorHref(saved.id, nextState)}?saved`)
}
