import { and, eq } from 'drizzle-orm';
import { recipeStates } from '#lib/recipes/draft.ts';
import type { Database } from '../db/connect.ts';
import { category, recipe } from '../db/schema.ts';
import { readRecipeContent } from './content.ts';

export function readPublishedRecipe(db: Database, id: string) {
  return db.transaction(async (tx) => {
    const [details] = await tx.select({
      ownerId: recipe.ownerId,
      title: recipe.title,
      description: recipe.description,
      yield: recipe.yield,
      prepMinutes: recipe.prepMinutes,
      cookMinutes: recipe.cookMinutes,
      categoryName: category.name
    }).from(recipe).innerJoin(category, eq(recipe.categoryId, category.id))
      .where(and(eq(recipe.id, id), eq(recipe.state, recipeStates.published)));
    if (!details) return;

    return { ...details, ...await readRecipeContent(tx, id) };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
