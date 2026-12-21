import { asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { recipeStates, type RecipeDetails, type RecipeForm, type RecipeState } from '#lib/recipes/draft.ts';
import type { Database } from '../db/connect.ts';
import { isRecipeCategoryConflict } from '../db/errors.ts';
import { recipe, recipeIngredient, recipeStep, user } from '../db/schema.ts';
import { canEditOtherRecipes, canManageRecipe, managesAllRecipes, type RecipeActor } from './access.ts';
import { readRecipeContent } from './content.ts';

type RecipeTarget = { id: string; state: RecipeState };
type RecipeVersion = RecipeTarget & { revision: number };
type RecipeRevision = Pick<RecipeVersion, 'id' | 'revision'>;

function manageableRecipes(actor: RecipeActor) {
  return managesAllRecipes(actor) ? undefined : eq(recipe.ownerId, actor.id);
}

function recipeInScope({ id, state }: RecipeTarget, ownerScope?: SQL) {
  const target = sql`${eq(recipe.id, id)} and ${eq(recipe.state, state)}`;
  return ownerScope ? sql`${target} and ${ownerScope}` : target;
}

function managedRecipe(actor: RecipeActor, target: RecipeTarget) {
  return recipeInScope(target, manageableRecipes(actor));
}

function editableRecipe(actor: RecipeActor, target: RecipeTarget) {
  return canEditOtherRecipes(actor, target.state) ? recipeInScope(target) : managedRecipe(actor, target);
}

function atRevision(scope: SQL, revision: number) {
  return sql`(${scope}) and ${eq(recipe.revision, revision)}`;
}

async function missingOrStale(db: Pick<Database, 'select'>, scope: SQL) {
  const [current] = await db.select({ id: recipe.id }).from(recipe).where(scope);
  return current ? { status: 'stale' } as const : { status: 'missing' } as const;
}

function recipeChanged() {
  return { updatedAt: new Date(), revision: sql`${recipe.revision} + 1` };
}

export function listManagedRecipes(db: Database, actor: RecipeActor) {
  return db.select({
    id: recipe.id, title: recipe.title, state: recipe.state, ownerEmail: user.email
  }).from(recipe).innerJoin(user, eq(recipe.ownerId, user.id))
    .where(manageableRecipes(actor))
    .orderBy(desc(recipe.updatedAt), asc(recipe.id));
}

export function readRecipeForEditing(db: Database, actor: RecipeActor, id: string, state: RecipeState) {
  return db.transaction(async (tx) => {
    const [stored] = await tx.select().from(recipe).where(editableRecipe(actor, { id, state }));
    if (!stored) return;

    const { ingredients, steps } = await readRecipeContent(tx, id);

    const values: RecipeForm = {
      title: stored.title,
      categoryId: stored.categoryId ?? '',
      description: stored.description,
      yield: stored.yield,
      prepMinutes: stored.prepMinutes?.toString() ?? '',
      cookMinutes: stored.cookMinutes?.toString() ?? '',
      ingredients: ingredients.map(({ unit, ...ingredient }) => ({ ...ingredient, unit: unit ?? '' })),
      steps
    };

    return { values, revision: stored.revision, canManageRecipe: canManageRecipe(actor, stored.ownerId) };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

export function saveRecipe(
  db: Database,
  actor: RecipeActor,
  content: RecipeDetails,
  edit?: { version: RecipeVersion; nextState: RecipeState }
) {
  const { ingredients, steps, ...details } = content;

  return db.transaction(async (tx) => {
    const update = edit && {
      ...edit,
      scope: edit.version.state === edit.nextState
        ? editableRecipe(actor, edit.version) : managedRecipe(actor, edit.version)
    };
    const [stored] = update
      ? await tx.update(recipe).set({ ...details, ...recipeChanged(), state: update.nextState })
        .where(atRevision(update.scope, update.version.revision)).returning({ id: recipe.id })
      : await tx.insert(recipe).values({ ...details, ownerId: actor.id }).returning({ id: recipe.id });

    if (!stored) {
      if (!update) throw new Error('Creating a draft returned no recipe.');
      return missingOrStale(tx, update.scope);
    }

    if (update) {
      await tx.delete(recipeIngredient).where(eq(recipeIngredient.recipeId, stored.id));
      await tx.delete(recipeStep).where(eq(recipeStep.recipeId, stored.id));
    }
    if (ingredients.length) {
      await tx.insert(recipeIngredient).values(ingredients.map((ingredient, position) => ({
        ...ingredient, position, recipeId: stored.id
      })));
    }
    if (steps.length) {
      await tx.insert(recipeStep).values(steps.map((instruction, position) => ({
        instruction, position, recipeId: stored.id
      })));
    }

    return { status: 'saved', id: stored.id } as const;
  }).catch((error: unknown) => {
    if (isRecipeCategoryConflict(error)) return { status: 'category-not-found' } as const;
    throw error;
  });
}

export async function unpublishRecipe(db: Database, actor: RecipeActor, target: RecipeRevision) {
  const scope = managedRecipe(actor, { id: target.id, state: recipeStates.published });
  const [unpublished] = await db.update(recipe).set({ ...recipeChanged(), state: recipeStates.draft })
    .where(atRevision(scope, target.revision)).returning({ id: recipe.id });
  return unpublished ? { status: 'changed' } as const : missingOrStale(db, scope);
}

export async function deleteDraft(db: Database, actor: RecipeActor, target: RecipeRevision) {
  const scope = managedRecipe(actor, { id: target.id, state: recipeStates.draft });
  const [deleted] = await db.delete(recipe).where(atRevision(scope, target.revision)).returning({ id: recipe.id });
  return deleted ? { status: 'changed' } as const : missingOrStale(db, scope);
}
