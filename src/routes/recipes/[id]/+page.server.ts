import { error, fail, redirect } from '@sveltejs/kit';
import { recipeStates } from '#lib/recipes/draft.ts';
import { publicRecipeHref, recipeEditorHref } from '#lib/recipes/links.ts';
import { invalidRecipeRatingMessage, parseRecipeRating } from '#lib/recipes/ratings.ts';
import { isRecipeSlug } from '#lib/recipes/slugs.ts';
import { db } from '#lib/server/db/index.ts';
import { canEditRecipe } from '#lib/server/recipes/access.ts';
import { updateRecipeEngagement } from '#lib/server/recipes/engagement.ts';
import { readPublishedRecipe } from '#lib/server/recipes/published.ts';
import { isUuid } from '#lib/uuid.ts';
import type { Actions, PageServerLoad } from './$types';

function requireRecipeReference(reference: string) {
  if (!isUuid(reference) && !isRecipeSlug(reference)) error(404, 'Recipe not found.');
  return reference;
}

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const reference = requireRecipeReference(params.id);
  const published = await readPublishedRecipe(db, reference, locals.user?.id);
  if (!published) error(404, 'Recipe not found.');
  const { id, slug, ownerId, personalChoices, ...details } = published;
  if (slug && params.id !== slug) redirect(307, publicRecipeHref(slug));
  return {
    recipe: details,
    recipeId: id,
    personalChoices,
    editHref: canEditRecipe(locals.user, ownerId, recipeStates.published)
      ? recipeEditorHref(id, recipeStates.published) : null
  };
};

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    if (!locals.user) error(401, 'Sign in to favorite or rate recipes.');
    const reference = requireRecipeReference(params.id);
    const form = await request.formData();
    const intent = form.get('intent');
    let change: Parameters<typeof updateRecipeEngagement>[3];

    switch (intent) {
      case 'favorite':
      case 'unfavorite':
        change = { favorite: intent === 'favorite' };
        break;
      case 'save-rating': {
        const rating = parseRecipeRating(form.get('rating'));
        if (rating === undefined) return fail(400, { message: invalidRecipeRatingMessage });
        change = { rating };
        break;
      }
      case 'remove-rating':
        change = { rating: null };
        break;
      default:
        return fail(400, { message: 'Choose a favorite or rating action.' });
    }

    const updated = await updateRecipeEngagement(db, locals.user.id, reference, change);
    if (!updated) error(404, 'Recipe not found.');
    redirect(303, `${publicRecipeHref(updated.slug ?? updated.id)}#favorites-and-ratings`);
  }
};
