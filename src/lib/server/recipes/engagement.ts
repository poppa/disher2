import { and, asc, count, eq, sql } from 'drizzle-orm'
import { recipeStates } from '#lib/recipes/draft.ts'
import {
  halfPointsPerRatingPoint,
  ratingSummaryDecimalPlaces,
} from '#lib/recipes/ratings.ts'
import type { Database } from '../db/connect.ts'
import { recipe, recipeFavorite, recipeRating } from '../db/schema.ts'
import { recipeByReference } from './slugs.ts'

export type RecipeEngagementChange =
  { favorite: boolean } | { ratingHalfPoints: number | null }

export function updateRecipeEngagement(
  db: Database,
  userId: string,
  reference: string,
  change: RecipeEngagementChange,
) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: recipe.id, slug: recipe.slug })
      .from(recipe)
      .where(
        and(
          recipeByReference(tx, reference),
          eq(recipe.state, recipeStates.published),
        ),
      )
      .for('share')
    if (!target) return

    const identity = { recipeId: target.id, userId }
    if ('favorite' in change) {
      if (change.favorite) {
        await tx.insert(recipeFavorite).values(identity).onConflictDoNothing()
      } else {
        await tx
          .delete(recipeFavorite)
          .where(
            and(
              eq(recipeFavorite.recipeId, target.id),
              eq(recipeFavorite.userId, userId),
            ),
          )
      }
    } else if (change.ratingHalfPoints === null) {
      await tx
        .delete(recipeRating)
        .where(
          and(
            eq(recipeRating.recipeId, target.id),
            eq(recipeRating.userId, userId),
          ),
        )
    } else {
      const halfPoints = change.ratingHalfPoints
      await tx
        .insert(recipeRating)
        .values({ ...identity, halfPoints })
        .onConflictDoUpdate({
          target: [recipeRating.userId, recipeRating.recipeId],
          set: { halfPoints },
        })
    }
    return target
  })
}

export type RatingSummary = Awaited<ReturnType<typeof readRecipeRatingSummary>>

export async function readRecipeRatingSummary(
  db: Pick<Database, 'select'>,
  recipeId: string,
) {
  const [summary] = await db
    .select({
      average: sql<
        string | null
      >`round(avg(${recipeRating.halfPoints}) / ${halfPointsPerRatingPoint}, ${ratingSummaryDecimalPlaces})::text`,
      count: count(),
    })
    .from(recipeRating)
    .where(eq(recipeRating.recipeId, recipeId))
  return summary
}

export async function readPersonalRecipeChoices(
  db: Pick<Database, 'select'>,
  recipeId: string,
  userId: string,
) {
  const [favorite] = await db
    .select({ recipeId: recipeFavorite.recipeId })
    .from(recipeFavorite)
    .where(
      and(
        eq(recipeFavorite.recipeId, recipeId),
        eq(recipeFavorite.userId, userId),
      ),
    )
  const [rating] = await db
    .select({ halfPoints: recipeRating.halfPoints })
    .from(recipeRating)
    .where(
      and(eq(recipeRating.recipeId, recipeId), eq(recipeRating.userId, userId)),
    )
  return {
    favorite: Boolean(favorite),
    rating: rating ? rating.halfPoints / halfPointsPerRatingPoint : null,
  }
}

export function listFavoriteRecipes(
  db: Pick<Database, 'select'>,
  userId: string,
) {
  return db
    .select({ id: recipe.id, slug: recipe.slug, title: recipe.title })
    .from(recipeFavorite)
    .innerJoin(recipe, eq(recipeFavorite.recipeId, recipe.id))
    .where(
      and(
        eq(recipeFavorite.userId, userId),
        eq(recipe.state, recipeStates.published),
      ),
    )
    .orderBy(sql`lower(${recipe.title})`, asc(recipe.id))
}
