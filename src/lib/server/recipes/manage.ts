import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { recipeStates, type RecipeDetails, type RecipeForm, type RecipeState } from '#lib/recipes/draft.ts';
import type { Database } from '../db/connect.ts';
import { isRecipeCategoryConflict } from '../db/errors.ts';
import { recipe, recipeIngredient, recipeStep, user } from '../db/schema.ts';
import { managesAllRecipes, type RecipeActor } from './access.ts';
import { readRecipeContent } from './content.ts';

type RecipeVersion = { id: string; revision: number; state: RecipeState };
type RecipeRevision = Pick<RecipeVersion, 'id' | 'revision'>;

function manageableRecipes(actor: RecipeActor) {
  return managesAllRecipes(actor) ? undefined : eq(recipe.ownerId, actor.id);
}

function managedRecipe(actor: RecipeActor, { id, state }: Omit<RecipeVersion, 'revision'>) {
  return and(eq(recipe.id, id), eq(recipe.state, state), manageableRecipes(actor));
}

function currentRecipeVersion(actor: RecipeActor, version: RecipeVersion) {
  return and(managedRecipe(actor, version), eq(recipe.revision, version.revision));
}

async function missingOrStale(db: Pick<Database, 'select'>, actor: RecipeActor, version: RecipeVersion) {
  const [current] = await db.select({ id: recipe.id }).from(recipe).where(managedRecipe(actor, version));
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
    const [stored] = await tx.select().from(recipe).where(managedRecipe(actor, { id, state }));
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

    return { values, revision: stored.revision };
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
    const [stored] = edit
      ? await tx.update(recipe).set({ ...details, ...recipeChanged(), state: edit.nextState })
        .where(currentRecipeVersion(actor, edit.version)).returning({ id: recipe.id })
      : await tx.insert(recipe).values({ ...details, ownerId: actor.id }).returning({ id: recipe.id });

    if (!stored) {
      if (!edit) throw new Error('Creating a draft returned no recipe.');
      return missingOrStale(tx, actor, edit.version);
    }

    if (edit) {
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
  const version = { ...target, state: recipeStates.published };
  const [unpublished] = await db.update(recipe).set({ ...recipeChanged(), state: recipeStates.draft })
    .where(currentRecipeVersion(actor, version)).returning({ id: recipe.id });
  return unpublished ? { status: 'changed' } as const : missingOrStale(db, actor, version);
}

export async function deleteDraft(db: Database, actor: RecipeActor, target: RecipeRevision) {
  const version = { ...target, state: recipeStates.draft };
  const [deleted] = await db.delete(recipe).where(currentRecipeVersion(actor, version)).returning({ id: recipe.id });
  return deleted ? { status: 'changed' } as const : missingOrStale(db, actor, version);
}
