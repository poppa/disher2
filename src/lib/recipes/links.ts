import { recipeStates, type RecipeState } from './draft.ts';

export function publicRecipeHref(id: string) {
  return `/recipes/${id}`;
}

export function recipeEditorHref(id: string, state: RecipeState) {
  return state === recipeStates.draft ? `/recipes/drafts/${id}` : `${publicRecipeHref(id)}/edit`;
}
