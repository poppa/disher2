import { eq } from 'drizzle-orm';
import type { Database } from '../db/connect.ts';
import { recipeIngredient, recipeStep } from '../db/schema.ts';

export async function readRecipeContent(db: Pick<Database, 'select'>, id: string) {
  const ingredients = await db.select({
    name: recipeIngredient.name, kind: recipeIngredient.kind,
    amount: recipeIngredient.amount, unit: recipeIngredient.unit
  }).from(recipeIngredient).where(eq(recipeIngredient.recipeId, id)).orderBy(recipeIngredient.position);
  const steps = await db.select({ instruction: recipeStep.instruction }).from(recipeStep)
    .where(eq(recipeStep.recipeId, id)).orderBy(recipeStep.position);

  return { ingredients, steps: steps.map(({ instruction }) => instruction) };
}
