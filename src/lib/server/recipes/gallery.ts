import { randomUUID } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import { neighborAfterRemoval, recipeStates } from '#lib/recipes/draft.ts'
import { galleryActions, maxRecipeImages } from '#lib/recipes/images.ts'
import type { Database } from '../db/connect.ts'
import { recipe, recipeImage } from '../db/schema.ts'
import { canEditRecipe, type RecipeActor } from './access.ts'
import { removeRecipeImageFiles, writeRecipeImageFiles } from './image-files.ts'
import {
  generateRecipeImageFiles,
  InvalidRecipeImage,
} from './image-variants.ts'

type GalleryChange =
  | { kind: typeof galleryActions.upload; file: File; altText: string }
  | { kind: typeof galleryActions.describe; imageId: string; altText: string }
  | {
      kind: typeof galleryActions.cover | typeof galleryActions.remove
      imageId: string
    }
  | {
      kind: typeof galleryActions.moveUp | typeof galleryActions.moveDown
      imageId: string
      position: number
    }

function galleryRecipe(db: Pick<Database, 'select'>, recipeId: string) {
  return db
    .select({
      id: recipe.id,
      title: recipe.title,
      ownerId: recipe.ownerId,
      state: recipe.state,
    })
    .from(recipe)
    .where(eq(recipe.id, recipeId))
}

export type RecipeImage = Awaited<ReturnType<typeof listRecipeImages>>[number]

export function listRecipeImages(
  db: Pick<Database, 'select'>,
  recipeId: string,
) {
  return db
    .select({
      id: recipeImage.id,
      position: recipeImage.position,
      altText: recipeImage.altText,
      isCover: recipeImage.isCover,
    })
    .from(recipeImage)
    .where(eq(recipeImage.recipeId, recipeId))
    .orderBy(asc(recipeImage.position), asc(recipeImage.id))
}

export function readRecipeGallery(
  db: Database,
  actor: RecipeActor,
  recipeId: string,
) {
  return db.transaction(
    async (tx) => {
      const [target] = await galleryRecipe(tx, recipeId)
      if (!target || !canEditRecipe(actor, target.ownerId, target.state)) return
      return {
        recipeId: target.id,
        title: target.title,
        state: target.state,
        images: await listRecipeImages(tx, target.id),
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

export async function changeRecipeGallery(
  db: Database,
  actor: RecipeActor,
  recipeId: string,
  change: GalleryChange,
) {
  let uploaded: { recipeId: string; imageId: string } | undefined
  try {
    const result = await db.transaction(async (tx) => {
      const [target] = await galleryRecipe(tx, recipeId).for('update')
      if (!target || !canEditRecipe(actor, target.ownerId, target.state))
        return { status: 'missing' } as const
      const images = await listRecipeImages(tx, target.id)
      if (change.kind === galleryActions.upload) {
        if (images.length >= maxRecipeImages) return { status: 'full' } as const
        const files = await generateRecipeImageFiles(change.file)
        const imageId = randomUUID()
        await writeRecipeImageFiles(target.id, imageId, files)
        uploaded = { recipeId: target.id, imageId }
        await tx.insert(recipeImage).values({
          id: imageId,
          recipeId: target.id,
          position: (images.at(-1)?.position ?? -1) + 1,
          altText: change.altText,
        })
        return { status: 'added' } as const
      }

      const index = images.findIndex(({ id }) => id === change.imageId)
      const image = images[index]
      if (!image) return { status: 'missing' } as const
      const matchingImage = eq(recipeImage.id, image.id)

      switch (change.kind) {
        case galleryActions.describe:
          await tx
            .update(recipeImage)
            .set({ altText: change.altText })
            .where(matchingImage)
          return { status: 'updated' } as const
        case galleryActions.cover:
          await tx
            .update(recipeImage)
            .set({ isCover: false })
            .where(
              and(
                eq(recipeImage.recipeId, target.id),
                eq(recipeImage.isCover, true),
              ),
            )
          await tx
            .update(recipeImage)
            .set({ isCover: true })
            .where(matchingImage)
          return { status: 'cover' } as const
        case galleryActions.remove:
          await tx.delete(recipeImage).where(matchingImage)
          return {
            status: 'removed',
            neighborId: neighborAfterRemoval(images, index)?.id,
            recipeId: target.id,
            imageId: image.id,
          } as const
        case galleryActions.moveUp:
        case galleryActions.moveDown: {
          if (image.position !== change.position)
            return { status: 'stale' } as const
          const neighbor =
            images[index + (change.kind === galleryActions.moveUp ? -1 : 1)]
          if (neighbor) {
            await tx
              .update(recipeImage)
              .set({ position: neighbor.position })
              .where(matchingImage)
            await tx
              .update(recipeImage)
              .set({ position: image.position })
              .where(eq(recipeImage.id, neighbor.id))
          }
          return { status: 'ordered' } as const
        }
      }
    })

    if (result.status === 'removed') {
      await removeRecipeImageFiles(result.recipeId, result.imageId).catch(
        (error: unknown) =>
          console.error('Could not remove deleted recipe image files.', error),
      )
    }
    return result
  } catch (error) {
    if (uploaded)
      await removeRecipeImageFiles(uploaded.recipeId, uploaded.imageId)
    if (error instanceof InvalidRecipeImage)
      return { status: 'invalid-image', message: error.message } as const
    throw error
  }
}

export async function readVisibleRecipeImage(
  db: Database,
  actor: RecipeActor | null,
  recipeId: string,
  imageId: string,
) {
  const [image] = await db
    .select({
      id: recipeImage.id,
      recipeId: recipeImage.recipeId,
      state: recipe.state,
      ownerId: recipe.ownerId,
    })
    .from(recipeImage)
    .innerJoin(recipe, eq(recipe.id, recipeImage.recipeId))
    .where(and(eq(recipeImage.id, imageId), eq(recipeImage.recipeId, recipeId)))
  if (
    image?.state === recipeStates.published ||
    (image && canEditRecipe(actor, image.ownerId, image.state))
  )
    return image
}
