import {
  and,
  asc,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import { recipeStates } from '#lib/recipes/draft.ts'
import { listCategories } from '../categories/manage.ts'
import {
  categoryBranchIds,
  categoryChoices,
  categoryTree,
  findCategoryBranch,
} from '../categories/tree.ts'
import type { Database } from '../db/connect.ts'
import {
  category,
  recipe,
  recipeFavorite,
  recipeImage,
  recipeTagAssignment,
} from '../db/schema.ts'
import { readRecipeContent } from './content.ts'
import {
  readPersonalRecipeChoices,
  readRecipeRatingSummary,
} from './engagement.ts'
import { listRecipeImages } from './gallery.ts'
import { recipeByReference } from './slugs.ts'
import { listPublishedRecipeTags, readRecipeTags } from './tags.ts'

const isPublished = eq(recipe.state, recipeStates.published)
const latestRecipeLimit = 10
const titleOrder = [sql`lower(${recipe.title})`, asc(recipe.id)]

function recipePreviews(db: Pick<Database, 'select'>, filter: SQL | undefined) {
  return db
    .select({
      id: recipe.id,
      slug: recipe.slug,
      title: recipe.title,
      categoryName: category.name,
      coverImageId: recipeImage.id,
      coverAltText: recipeImage.altText,
    })
    .from(recipe)
    .innerJoin(category, eq(recipe.categoryId, category.id))
    .leftJoin(
      recipeImage,
      eq(
        recipeImage.id,
        sql`(
      select ${recipeImage.id} from ${recipeImage} where ${recipeImage.recipeId} = ${recipe.id}
      order by ${recipeImage.isCover} desc, ${recipeImage.position}, ${recipeImage.id} limit 1
    )`,
      ),
    )
    .where(and(isPublished, filter))
}

export type RecipePreview = Awaited<ReturnType<typeof recipePreviews>>[number]

export function listFavoriteRecipes(
  db: Pick<Database, 'select'>,
  userId: string,
) {
  const favoriteIds = db
    .select({ recipeId: recipeFavorite.recipeId })
    .from(recipeFavorite)
    .where(eq(recipeFavorite.userId, userId))
  return recipePreviews(db, inArray(recipe.id, favoriteIds)).orderBy(
    ...titleOrder,
  )
}

async function landingPageHero(
  db: Pick<Database, 'select'>,
  preview: RecipePreview,
) {
  const [details] = await db
    .select({ description: recipe.description })
    .from(recipe)
    .where(eq(recipe.id, preview.id))
  const ratingSummary = await readRecipeRatingSummary(db, preview.id)
  return { ...preview, description: details.description, ratingSummary }
}

export type LandingPageHero = Awaited<ReturnType<typeof landingPageHero>>

export function landingPageRecipes(db: Database) {
  return db.transaction(
    async (tx) => {
      const newestFirst = [desc(recipe.firstPublishedAt), ...titleOrder]
      const [lead, ...moreFeatured] = await recipePreviews(
        tx,
        isNotNull(recipe.promotionPriority),
      ).orderBy(desc(recipe.promotionPriority), ...newestFirst)
      const hero = lead ? await landingPageHero(tx, lead) : null
      const latest = await recipePreviews(tx, isNull(recipe.promotionPriority))
        .orderBy(...newestFirst)
        .limit(latestRecipeLimit)
      return { hero, moreFeatured, latest }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

export async function setRecipePromotion(
  db: Database,
  reference: string,
  priority: number | null,
) {
  const [updated] = await db
    .update(recipe)
    .set({ promotionPriority: priority })
    .where(and(recipeByReference(db, reference), isPublished))
    .returning({ id: recipe.id, slug: recipe.slug })
  return updated
}

function recipeTitleMatches(search: string) {
  // Some letters, such as the two lowercase forms of Greek sigma, only match in uppercase.
  return or(
    sql`strpos(lower(${recipe.title}), lower(${search})) > 0`,
    sql`strpos(upper(${recipe.title}), upper(${search})) > 0`,
  )
}

export function browsePublishedRecipes(
  db: Database,
  filters: { search: string; categoryId: string | null; tagKey: string },
) {
  return db.transaction(
    async (tx) => {
      const { search, categoryId, tagKey } = filters
      const tree = categoryTree(await listCategories(tx))
      const selected = categoryId
        ? findCategoryBranch(tree, categoryId)
        : undefined
      if (categoryId && !selected) return

      const titleMatches = search ? recipeTitleMatches(search) : undefined
      const categoryMatches = selected
        ? inArray(recipe.categoryId, categoryBranchIds(selected))
        : undefined
      const tagMatches = tagKey
        ? exists(
            tx
              .select({ key: recipeTagAssignment.tagKey })
              .from(recipeTagAssignment)
              .where(
                and(
                  eq(recipeTagAssignment.recipeId, recipe.id),
                  eq(recipeTagAssignment.tagKey, tagKey),
                ),
              ),
          )
        : undefined
      const recipes = await recipePreviews(
        tx,
        and(titleMatches, categoryMatches, tagMatches),
      ).orderBy(...titleOrder)

      const selectedCategory = selected
        ? categoryChoices(tree).find(({ id }) => id === selected.id)
        : null
      const [selectedTag] = tagKey
        ? await listPublishedRecipeTags(tx, tagKey)
        : []
      return { tree, selectedCategory, selectedTag, recipes }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

export function readPublishedRecipe(
  db: Database,
  reference: string,
  userId?: string,
) {
  return db.transaction(
    async (tx) => {
      const [details] = await tx
        .select({
          id: recipe.id,
          slug: recipe.slug,
          ownerId: recipe.ownerId,
          promotionPriority: recipe.promotionPriority,
          title: recipe.title,
          description: recipe.description,
          yield: recipe.yield,
          prepMinutes: recipe.prepMinutes,
          cookMinutes: recipe.cookMinutes,
          categoryName: category.name,
        })
        .from(recipe)
        .innerJoin(category, eq(recipe.categoryId, category.id))
        .where(and(recipeByReference(tx, reference), isPublished))
      if (!details) return

      const content = await readRecipeContent(tx, details.id)
      const images = await listRecipeImages(tx, details.id)
      const tags = await readRecipeTags(tx, details.id, true)
      const ratingSummary = await readRecipeRatingSummary(tx, details.id)
      const personalChoices = userId
        ? await readPersonalRecipeChoices(tx, details.id, userId)
        : null
      return {
        ...details,
        ...content,
        images,
        tags,
        ratingSummary,
        personalChoices,
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}
