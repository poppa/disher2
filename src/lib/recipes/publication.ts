import { recipeStates, validateDraft, type DraftForm, type DraftValidation, type RecipeState } from './draft.ts';

export function validateRecipeSave(values: DraftForm, state: RecipeState): DraftValidation {
  return state === recipeStates.published ? validatePublication(values) : validateDraft(values);
}

export function validatePublication(values: DraftForm): DraftValidation {
  const result = validateDraft(values);
  if (!result.ok) return result;

  const { draft } = result;
  if (!draft.title) return { ok: false, message: 'Enter a recipe title.' };
  if (!draft.ingredients.length) return { ok: false, message: 'Add at least one ingredient.' };
  if (draft.ingredients.some(({ name, amount, kind, unit }) => !name || !amount || (kind === 'measured' && !unit))) {
    return { ok: false, message: 'Complete the name and quantity for each ingredient. Measured quantities need a unit.' };
  }
  if (!draft.steps.length) return { ok: false, message: 'Add at least one preparation step.' };
  if (draft.steps.some((step) => !step)) return { ok: false, message: 'Complete each preparation step.' };
  if (!draft.categoryId) return { ok: false, message: 'Choose a category before publishing.' };
  return result;
}
