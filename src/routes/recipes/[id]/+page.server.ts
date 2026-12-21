import { error } from '@sveltejs/kit';
import { recipeStates } from '#lib/recipes/draft.ts';
import { recipeEditorHref } from '#lib/recipes/links.ts';
import { db } from '#lib/server/db/index.ts';
import { canEditRecipe } from '#lib/server/recipes/access.ts';
import { readPublishedRecipe } from '#lib/server/recipes/published.ts';
import { isUuid } from '#lib/uuid.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  if (!isUuid(params.id)) error(404, 'Recipe not found.');
  const recipe = await readPublishedRecipe(db, params.id);
  if (!recipe) error(404, 'Recipe not found.');
  const { ownerId, ...details } = recipe;
  return {
    recipe: details,
    editHref: canEditRecipe(locals.user, ownerId, recipeStates.published)
      ? recipeEditorHref(params.id, recipeStates.published) : null
  };
};
