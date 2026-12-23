import { error, fail, redirect } from '@sveltejs/kit'
import { recipeStates } from '#lib/recipes/draft.ts'
import {
  recipeEngagementAnchor,
  recipeEngagementIntents,
  recipeFavoriteAnchor,
} from '#lib/recipes/engagement.ts'
import { publicRecipeHref, recipeEditorHref } from '#lib/recipes/links.ts'
import {
  invalidPromotionPriorityMessage,
  parsePromotionPriority,
  promotionAnchor,
  promotionIntents,
} from '#lib/recipes/promotions.ts'
import {
  invalidRecipeRatingMessage,
  parseRecipeRatingHalfPoints,
} from '#lib/recipes/ratings.ts'
import { isRecipeSlug } from '#lib/recipes/slugs.ts'
import { db } from '#lib/server/db/index.ts'
import { canEditRecipe, canPromoteRecipes } from '#lib/server/recipes/access.ts'
import {
  updateRecipeEngagement,
  type RecipeEngagementChange,
} from '#lib/server/recipes/engagement.ts'
import {
  readPublishedRecipe,
  setRecipePromotion,
} from '#lib/server/recipes/published.ts'
import { isUuid } from '#lib/uuid.ts'
import type { Actions, PageServerLoad } from './$types'

function requireRecipeReference(reference: string) {
  if (!isUuid(reference) && !isRecipeSlug(reference))
    error(404, 'Recipe not found.')
  return reference
}

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' })
  const reference = requireRecipeReference(params.id)
  const published = await readPublishedRecipe(db, reference, locals.user?.id)
  if (!published) error(404, 'Recipe not found.')
  const { id, slug, ownerId, personalChoices, promotionPriority, ...details } =
    published
  if (slug && params.id !== slug) redirect(307, publicRecipeHref(slug))
  return {
    recipe: details,
    recipeId: id,
    personalChoices,
    promotion: canPromoteRecipes(locals.user)
      ? { priority: promotionPriority }
      : null,
    editHref: canEditRecipe(locals.user, ownerId, recipeStates.published)
      ? recipeEditorHref(id, recipeStates.published)
      : null,
  }
}

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    if (!locals.user) error(401, 'Sign in to perform this action.')
    const reference = requireRecipeReference(params.id)
    const form = await request.formData()
    const intent = form.get('intent')
    if (
      intent === promotionIntents.save ||
      intent === promotionIntents.remove
    ) {
      if (!canPromoteRecipes(locals.user))
        error(403, 'Only Editors and Admins can promote recipes.')
      const priority =
        intent === promotionIntents.remove
          ? null
          : parsePromotionPriority(form.get('priority'))
      if (priority === undefined)
        return fail(400, { promotionError: invalidPromotionPriorityMessage })
      const updated = await setRecipePromotion(db, reference, priority)
      if (!updated) error(404, 'Recipe not found.')
      redirect(
        303,
        `${publicRecipeHref(updated.slug ?? updated.id)}#${promotionAnchor}`,
      )
    }

    let change: RecipeEngagementChange
    switch (intent) {
      case recipeEngagementIntents.favorite:
      case recipeEngagementIntents.unfavorite:
        change = { favorite: intent === recipeEngagementIntents.favorite }
        break
      case recipeEngagementIntents.saveRating: {
        const ratingHalfPoints = parseRecipeRatingHalfPoints(form.get('rating'))
        if (ratingHalfPoints === undefined)
          return fail(400, { message: invalidRecipeRatingMessage })
        change = { ratingHalfPoints }
        break
      }
      case recipeEngagementIntents.removeRating:
        change = { ratingHalfPoints: null }
        break
      default:
        return fail(400, { message: 'Choose a favorite or rating action.' })
    }

    const updated = await updateRecipeEngagement(
      db,
      locals.user.id,
      reference,
      change,
    )
    if (!updated) error(404, 'Recipe not found.')
    const anchor =
      'favorite' in change ? recipeFavoriteAnchor : recipeEngagementAnchor
    redirect(303, `${publicRecipeHref(updated.slug ?? updated.id)}#${anchor}`)
  },
}
