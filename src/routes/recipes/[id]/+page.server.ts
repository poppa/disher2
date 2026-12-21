import { error, redirect } from '@sveltejs/kit';
import { recipeStates } from '#lib/recipes/draft.ts';
import { publicRecipeHref, recipeEditorHref } from '#lib/recipes/links.ts';
import { isRecipeSlug } from '#lib/recipes/slugs.ts';
import { db } from '#lib/server/db/index.ts';
import { canEditRecipe } from '#lib/server/recipes/access.ts';
import { readPublishedRecipe } from '#lib/server/recipes/published.ts';
import { isUuid } from '#lib/uuid.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  if (!isUuid(params.id) && !isRecipeSlug(params.id)) error(404, 'Recipe not found.');
  const recipe = await readPublishedRecipe(db, params.id);
  if (!recipe) error(404, 'Recipe not found.');
  const { id, slug, ownerId, ...details } = recipe;
  if (slug && params.id !== slug) redirect(307, publicRecipeHref(slug));
  return {
    recipe: details,
    recipeId: id,
    editHref: canEditRecipe(locals.user, ownerId, recipeStates.published)
      ? recipeEditorHref(id, recipeStates.published) : null
  };
};
