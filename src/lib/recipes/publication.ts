import {
  recipeStates,
  validateDraft,
  type RecipeForm,
  type RecipeValidation,
  type RecipeState,
} from './draft.ts'

export function validateRecipeSave(
  values: RecipeForm,
  state: RecipeState,
): RecipeValidation {
  return state === recipeStates.published
    ? validatePublication(values)
    : validateDraft(values)
}

export function validatePublication(values: RecipeForm): RecipeValidation {
  const result = validateDraft(values)
  if (!result.ok) return result

  const { recipe } = result
  if (!recipe.title)
    return { ok: false, section: 'details', message: 'Enter a recipe title.' }
  if (!recipe.ingredients.length)
    return {
      ok: false,
      section: 'ingredients',
      message: 'Add at least one ingredient.',
    }
  if (
    recipe.ingredients.some(
      ({ name, amount, kind, unit }) =>
        !name || !amount || (kind === 'measured' && !unit),
    )
  ) {
    return {
      ok: false,
      section: 'ingredients',
      message:
        'Complete the name and quantity for each ingredient. Measured quantities need a unit.',
    }
  }
  if (
    recipe.ingredients.some(
      ({ groupPosition }) =>
        groupPosition !== null && !recipe.ingredientGroups[groupPosition],
    )
  ) {
    return {
      ok: false,
      section: 'ingredients',
      message: 'Name each group that contains ingredients before publishing.',
    }
  }
  if (!recipe.steps.length)
    return {
      ok: false,
      section: 'steps',
      message: 'Add at least one preparation step.',
    }
  if (recipe.steps.some((step) => !step))
    return {
      ok: false,
      section: 'steps',
      message: 'Complete each preparation step.',
    }
  if (!recipe.categoryId)
    return {
      ok: false,
      section: 'details',
      message: 'Choose a category before publishing.',
    }
  return result
}
