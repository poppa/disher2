import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { recipeStates, type Draft, type DraftForm } from '#lib/recipes/draft.ts';
import type { Database } from '../db/connect.ts';
import { isRecipeCategoryConflict } from '../db/errors.ts';
import { recipe, recipeIngredient, recipeStep } from '../db/schema.ts';
import { readRecipeContent } from './content.ts';

function draftsOwnedBy(ownerId: string) {
  return and(eq(recipe.ownerId, ownerId), eq(recipe.state, recipeStates.draft));
}

function ownedDraft(ownerId: string, id: string) {
  return and(eq(recipe.id, id), draftsOwnedBy(ownerId));
}

export function listDrafts(db: Database, ownerId: string) {
  return db.select({ id: recipe.id, title: recipe.title }).from(recipe)
    .where(draftsOwnedBy(ownerId))
    .orderBy(desc(recipe.updatedAt), asc(recipe.id));
}

export function readDraft(db: Database, ownerId: string, id: string) {
  return db.transaction(async (tx) => {
    const [stored] = await tx.select().from(recipe).where(ownedDraft(ownerId, id));
    if (!stored) return;

    const { ingredients, steps } = await readRecipeContent(tx, id);

    const values: DraftForm = {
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

export function saveOwnedDraft(
  db: Database,
  ownerId: string,
  draft: Draft,
  options: { publish: boolean; existing?: { id: string; revision: number } }
) {
  const { ingredients, steps, ...details } = draft;
  const { existing, publish } = options;
  const state = publish ? recipeStates.published : recipeStates.draft;

  return db.transaction(async (tx) => {
    const [stored] = existing
      ? await tx.update(recipe).set({ ...details, state, updatedAt: new Date(), revision: sql`${recipe.revision} + 1` })
        .where(and(ownedDraft(ownerId, existing.id), eq(recipe.revision, existing.revision))).returning({ id: recipe.id })
      : await tx.insert(recipe).values({ ...details, ownerId, state }).returning({ id: recipe.id });

    if (!stored) {
      if (!existing) throw new Error('Creating a draft returned no recipe.');
      const [current] = await tx.select({ id: recipe.id }).from(recipe).where(ownedDraft(ownerId, existing.id));
      return { status: current ? 'stale' : 'missing' } as const;
    }

    if (existing) {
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
