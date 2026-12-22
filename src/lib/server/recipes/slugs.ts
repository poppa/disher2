import { eq, inArray } from 'drizzle-orm'
import { numberedRecipeSlug, recipeSlugSuggestion } from '#lib/recipes/slugs.ts'
import { isUuid } from '#lib/uuid.ts'
import type { Database } from '../db/connect.ts'
import { recipe, recipeSlug } from '../db/schema.ts'

export function recipeByReference(
  db: Pick<Database, 'select'>,
  reference: string,
) {
  return isUuid(reference)
    ? eq(recipe.id, reference)
    : inArray(
        recipe.id,
        db
          .select({ id: recipeSlug.recipeId })
          .from(recipeSlug)
          .where(eq(recipeSlug.slug, reference)),
      )
}

export async function reserveRecipeSlug(
  db: Pick<Database, 'insert' | 'select'>,
  recipeId: string,
  title: string,
  custom: string | null,
) {
  const base = custom ?? recipeSlugSuggestion(title)
  for (let number = 1; ; number++) {
    const slug = number === 1 ? base : numberedRecipeSlug(base, number)
    const [claimed] = await db
      .insert(recipeSlug)
      .values({ slug, recipeId })
      .onConflictDoNothing()
      .returning({ slug: recipeSlug.slug })
    if (claimed) return slug

    const [existing] = await db
      .select({ recipeId: recipeSlug.recipeId })
      .from(recipeSlug)
      .where(eq(recipeSlug.slug, slug))
    if (existing?.recipeId === recipeId) return slug
    if (custom !== null) return null
  }
}
