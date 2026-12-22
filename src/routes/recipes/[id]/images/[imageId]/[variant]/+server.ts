import { error } from '@sveltejs/kit'
import { isImageVariant, recipeImageMediaType } from '#lib/recipes/images.ts'
import { db } from '#lib/server/db/index.ts'
import { readVisibleRecipeImage } from '#lib/server/recipes/gallery.ts'
import { readRecipeImageFile } from '#lib/server/recipes/image-files.ts'
import { isUuid } from '#lib/uuid.ts'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ locals, params }) => {
  if (
    !isUuid(params.id) ||
    !isUuid(params.imageId) ||
    !isImageVariant(params.variant)
  )
    error(404, 'Image not found.')
  const image = await readVisibleRecipeImage(
    db,
    locals.user,
    params.id,
    params.imageId,
  )
  if (!image) error(404, 'Image not found.')
  const bytes = await readRecipeImageFile(
    image.recipeId,
    image.id,
    params.variant,
  )
  if (!bytes) error(404, 'Image not found.')

  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': recipeImageMediaType,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store',
    },
  })
}
