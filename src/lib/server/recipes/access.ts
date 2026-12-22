import { error } from '@sveltejs/kit'
import { recipeStates, type RecipeState } from '#lib/recipes/draft.ts'
import { roles } from '#lib/roles.ts'

export type RecipeActor = Pick<NonNullable<App.Locals['user']>, 'id' | 'role'>

export function requireRecipeActor(user: App.Locals['user']): RecipeActor {
  if (!user) error(403, 'Sign in to manage recipes.')
  return user
}

export function managesAllRecipes(actor: RecipeActor) {
  return actor.role === roles.admin
}

export function canManageRecipe(actor: RecipeActor | null, ownerId: string) {
  return actor !== null && (actor.id === ownerId || managesAllRecipes(actor))
}

export function canPromoteRecipes(actor: RecipeActor | null) {
  return actor?.role === roles.editor || actor?.role === roles.admin
}

export function canEditOtherRecipes(actor: RecipeActor, state: RecipeState) {
  return (
    managesAllRecipes(actor) ||
    (actor.role === roles.editor && state === recipeStates.published)
  )
}

export function canEditRecipe(
  actor: RecipeActor | null,
  ownerId: string,
  state: RecipeState,
) {
  return (
    actor !== null &&
    (actor.id === ownerId || canEditOtherRecipes(actor, state))
  )
}
