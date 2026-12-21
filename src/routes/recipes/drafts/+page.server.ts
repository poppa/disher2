import { recipeStates } from '#lib/recipes/draft.ts';
import { db } from '#lib/server/db/index.ts';
import { managesAllRecipes, requireRecipeActor } from '#lib/server/recipes/access.ts';
import { listManagedRecipes } from '#lib/server/recipes/manage.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const actor = requireRecipeActor(locals.user);
  const recipes = await listManagedRecipes(db, actor);
  return {
    drafts: recipes.filter(({ state }) => state === recipeStates.draft),
    published: recipes.filter(({ state }) => state === recipeStates.published),
    showOwner: managesAllRecipes(actor),
    draftDeleted: url.searchParams.has('deleted')
  };
};
