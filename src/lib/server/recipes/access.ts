import { error } from '@sveltejs/kit';
import { roles } from '#lib/roles.ts';

export type RecipeActor = Pick<NonNullable<App.Locals['user']>, 'id' | 'role'>;

export function requireRecipeActor(user: App.Locals['user']): RecipeActor {
  if (!user) error(403, 'Sign in to manage recipes.');
  return user;
}

export function managesAllRecipes(actor: RecipeActor) {
  return actor.role === roles.admin;
}

export function canManageRecipe(actor: RecipeActor | null, ownerId: string) {
  return actor !== null && (actor.id === ownerId || managesAllRecipes(actor));
}
