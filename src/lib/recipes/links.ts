import { recipeStates, type RecipeState } from './draft.ts';

export const publicRecipesPath = '/recipes';

export function browseRecipesHref({ search, categoryId }: { search?: string; categoryId?: string } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('q', search);
  if (categoryId) params.set('category', categoryId);
  const query = params.toString();
  return query ? `${publicRecipesPath}?${query}` : publicRecipesPath;
}

export function publicRecipeHref(id: string) {
  return `${publicRecipesPath}/${id}`;
}

export function recipeEditorHref(id: string, state: RecipeState) {
  return state === recipeStates.draft ? `/recipes/drafts/${id}` : `${publicRecipeHref(id)}/edit`;
}
