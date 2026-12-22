import { asc, desc, eq, sql, type SQL } from 'drizzle-orm'
import {
  recipeStates,
  type RecipeDetails,
  type RecipeForm,
  type RecipeState,
} from '#lib/recipes/draft.ts'
import type { Database } from '../db/connect.ts'
import { isRecipeCategoryConflict } from '../db/errors.ts'
import {
  recipe,
  recipeIngredient,
  recipeIngredientGroup,
  recipeStep,
  user,
} from '../db/schema.ts'
import {
  canEditOtherRecipes,
  canManageRecipe,
  managesAllRecipes,
  type RecipeActor,
} from './access.ts'
import { readRecipeContent } from './content.ts'
import { removeRecipeImageFiles } from './image-files.ts'
import { reserveRecipeSlug } from './slugs.ts'
import { readRecipeTags, writeRecipeTags } from './tags.ts'

type RecipeTarget = { id: string; state: RecipeState }
type RecipeVersion = RecipeTarget & { revision: number }
type RecipeRevision = Pick<RecipeVersion, 'id' | 'revision'>

function manageableRecipes(actor: RecipeActor) {
  return managesAllRecipes(actor) ? undefined : eq(recipe.ownerId, actor.id)
}

function recipeInScope({ id, state }: RecipeTarget, ownerScope?: SQL) {
  const target = sql`${eq(recipe.id, id)} and ${eq(recipe.state, state)}`
  return ownerScope ? sql`${target} and ${ownerScope}` : target
}

function managedRecipe(actor: RecipeActor, target: RecipeTarget) {
  return recipeInScope(target, manageableRecipes(actor))
}

function editableRecipe(actor: RecipeActor, target: RecipeTarget) {
  return canEditOtherRecipes(actor, target.state)
    ? recipeInScope(target)
    : managedRecipe(actor, target)
}

function atRevision(scope: SQL, revision: number) {
  return sql`(${scope}) and ${eq(recipe.revision, revision)}`
}

async function missingOrStale(db: Pick<Database, 'select'>, scope: SQL) {
  const [current] = await db.select({ id: recipe.id }).from(recipe).where(scope)
  return current
    ? ({ status: 'stale' } as const)
    : ({ status: 'missing' } as const)
}

function recipeChanged() {
  return { updatedAt: new Date(), revision: sql`${recipe.revision} + 1` }
}

export function listManagedRecipes(db: Database, actor: RecipeActor) {
  return db
    .select({
      id: recipe.id,
      title: recipe.title,
      state: recipe.state,
      ownerEmail: user.email,
    })
    .from(recipe)
    .innerJoin(user, eq(recipe.ownerId, user.id))
    .where(manageableRecipes(actor))
    .orderBy(desc(recipe.updatedAt), asc(recipe.id))
}

export function readRecipeForEditing(
  db: Database,
  actor: RecipeActor,
  id: string,
  state: RecipeState,
) {
  return db.transaction(
    async (tx) => {
      const [stored] = await tx
        .select()
        .from(recipe)
        .where(editableRecipe(actor, { id, state }))
      if (!stored) return

      const { ingredients, ingredientGroups, steps } = await readRecipeContent(
        tx,
        id,
      )
      const tags = await readRecipeTags(
        tx,
        id,
        state === recipeStates.published,
      )

      const values: RecipeForm = {
        title: stored.title,
        customSlug: stored.pendingSlug ?? '',
        categoryId: stored.categoryId ?? '',
        description: stored.description,
        yield: stored.yield,
        prepMinutes: stored.prepMinutes?.toString() ?? '',
        cookMinutes: stored.cookMinutes?.toString() ?? '',
        tags: tags.map(({ name }) => name),
        ingredientGroups,
        ingredients: ingredients.map(
          ({ unit, groupPosition, ...ingredient }) => ({
            ...ingredient,
            unit: unit ?? '',
            groupPosition: groupPosition?.toString() ?? '',
          }),
        ),
        steps,
      }

      return {
        values,
        revision: stored.revision,
        canManageRecipe: canManageRecipe(actor, stored.ownerId),
        slug: stored.slug,
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

export function saveRecipe(
  db: Database,
  actor: RecipeActor,
  content: RecipeDetails,
  edit?: { version: RecipeVersion; nextState: RecipeState },
  customSlug?: string,
) {
  const { ingredients, ingredientGroups, steps, tags, ...details } = content

  return db
    .transaction(async (tx) => {
      const update = edit && {
        ...edit,
        scope:
          edit.version.state === edit.nextState
            ? editableRecipe(actor, edit.version)
            : managedRecipe(actor, edit.version),
      }
      let id: string
      let slug: string | null = null
      if (update) {
        const [current] = await tx
          .select()
          .from(recipe)
          .where(atRevision(update.scope, update.version.revision))
          .for('update')
        if (!current) return missingOrStale(tx, update.scope)
        if (
          customSlug !== undefined &&
          !canManageRecipe(actor, current.ownerId)
        ) {
          return { status: 'slug-forbidden' } as const
        }

        id = current.id
        slug = current.slug
        let pendingSlug =
          customSlug === undefined ? current.pendingSlug : customSlug || null
        if (update.nextState === recipeStates.published) {
          if (!slug || (pendingSlug && pendingSlug !== slug)) {
            slug = await reserveRecipeSlug(tx, id, details.title, pendingSlug)
            if (!slug) return { status: 'slug-taken' } as const
          }
          pendingSlug = null
        }
        const firstPublication =
          update.nextState === recipeStates.published &&
          !current.firstPublishedAt
        await tx
          .update(recipe)
          .set({
            ...details,
            ...recipeChanged(),
            state: update.nextState,
            slug,
            pendingSlug,
            firstPublishedAt: firstPublication
              ? sql`statement_timestamp()`
              : undefined,
          })
          .where(eq(recipe.id, id))
        await tx
          .delete(recipeIngredient)
          .where(eq(recipeIngredient.recipeId, id))
        await tx
          .delete(recipeIngredientGroup)
          .where(eq(recipeIngredientGroup.recipeId, id))
        await tx.delete(recipeStep).where(eq(recipeStep.recipeId, id))
      } else {
        const [created] = await tx
          .insert(recipe)
          .values({
            ...details,
            ownerId: actor.id,
            pendingSlug: customSlug || null,
          })
          .returning({ id: recipe.id })
        if (!created) throw new Error('Creating a draft returned no recipe.')
        id = created.id
      }
      if (ingredientGroups.length) {
        await tx.insert(recipeIngredientGroup).values(
          ingredientGroups.map((name, position) => ({
            recipeId: id,
            name,
            position,
          })),
        )
      }
      if (ingredients.length) {
        await tx.insert(recipeIngredient).values(
          ingredients.map((ingredient, position) => ({
            ...ingredient,
            position,
            recipeId: id,
          })),
        )
      }
      if (steps.length) {
        await tx.insert(recipeStep).values(
          steps.map((instruction, position) => ({
            instruction,
            position,
            recipeId: id,
          })),
        )
      }

      await writeRecipeTags(
        tx,
        id,
        tags,
        edit?.nextState === recipeStates.published,
      )
      return { status: 'saved', id, slug } as const
    })
    .catch((error: unknown) => {
      if (isRecipeCategoryConflict(error))
        return { status: 'category-not-found' } as const
      throw error
    })
}

export async function unpublishRecipe(
  db: Database,
  actor: RecipeActor,
  target: RecipeRevision,
) {
  const scope = managedRecipe(actor, {
    id: target.id,
    state: recipeStates.published,
  })
  const [unpublished] = await db
    .update(recipe)
    .set({
      ...recipeChanged(),
      state: recipeStates.draft,
      promotionPriority: null,
    })
    .where(atRevision(scope, target.revision))
    .returning({ id: recipe.id })
  return unpublished
    ? ({ status: 'changed' } as const)
    : missingOrStale(db, scope)
}

export async function deleteDraft(
  db: Database,
  actor: RecipeActor,
  target: RecipeRevision,
) {
  const scope = managedRecipe(actor, {
    id: target.id,
    state: recipeStates.draft,
  })
  const [deleted] = await db
    .delete(recipe)
    .where(atRevision(scope, target.revision))
    .returning({ id: recipe.id })
  if (!deleted) return missingOrStale(db, scope)
  await removeRecipeImageFiles(deleted.id).catch((error: unknown) =>
    console.error(
      'Could not remove image files for the deleted recipe.',
      error,
    ),
  )
  return { status: 'changed' } as const
}
