import { and, eq, exists, isNotNull, sql } from 'drizzle-orm'
import { recipeStates } from '#lib/recipes/draft.ts'
import type { RecipeTag } from '#lib/recipes/tags.ts'
import type { Database } from '../db/connect.ts'
import { recipe, recipeTag, recipeTagAssignment } from '../db/schema.ts'

export async function writeRecipeTags(
  tx: Pick<Database, 'delete' | 'insert'>,
  recipeId: string,
  tags: RecipeTag[],
  published: boolean,
) {
  await tx
    .delete(recipeTagAssignment)
    .where(eq(recipeTagAssignment.recipeId, recipeId))
  if (!tags.length) return

  // Acquire shared tag keys in a consistent order when different recipes are saved concurrently.
  const catalogEntries = tags
    .map(({ key, name }) => ({ key, publishedName: published ? name : null }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  if (published) {
    await tx
      .insert(recipeTag)
      .values(catalogEntries)
      .onConflictDoUpdate({
        target: recipeTag.key,
        set: { publishedName: sql`excluded.published_name` },
        setWhere: sql`${recipeTag.publishedName} is null`,
      })
  } else {
    await tx.insert(recipeTag).values(catalogEntries).onConflictDoNothing()
  }
  await tx.insert(recipeTagAssignment).values(
    tags.map(({ key, name }, position) => ({
      recipeId,
      tagKey: key,
      name,
      position,
    })),
  )
}

export function readRecipeTags(
  db: Pick<Database, 'select'>,
  recipeId: string,
  published: boolean,
) {
  return db
    .select({
      key: recipeTagAssignment.tagKey,
      name: published
        ? sql<string>`coalesce(${recipeTag.publishedName}, ${recipeTagAssignment.name})`
        : recipeTagAssignment.name,
    })
    .from(recipeTagAssignment)
    .innerJoin(recipeTag, eq(recipeTagAssignment.tagKey, recipeTag.key))
    .where(eq(recipeTagAssignment.recipeId, recipeId))
    .orderBy(recipeTagAssignment.position)
}

export async function listPublishedRecipeTags(
  db: Pick<Database, 'select'>,
  key?: string,
): Promise<RecipeTag[]> {
  const publishedUse = db
    .select({ id: recipe.id })
    .from(recipeTagAssignment)
    .innerJoin(recipe, eq(recipe.id, recipeTagAssignment.recipeId))
    .where(
      and(
        eq(recipeTagAssignment.tagKey, recipeTag.key),
        eq(recipe.state, recipeStates.published),
      ),
    )
  return db
    .select({
      key: recipeTag.key,
      name: sql<string>`${recipeTag.publishedName}`,
    })
    .from(recipeTag)
    .where(
      and(
        isNotNull(recipeTag.publishedName),
        exists(publishedUse),
        key === undefined ? undefined : eq(recipeTag.key, key),
      ),
    )
}
