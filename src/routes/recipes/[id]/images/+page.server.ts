import { error, fail, redirect } from '@sveltejs/kit'
import {
  galleryActions,
  maxRecipeImages,
  recipeGalleryHref,
  recipeImageRequestBytes,
  recipeImageSizeMessage,
} from '#lib/recipes/images.ts'
import { db } from '#lib/server/db/index.ts'
import { requireRecipeActor } from '#lib/server/recipes/access.ts'
import {
  changeRecipeGallery,
  readRecipeGallery,
} from '#lib/server/recipes/gallery.ts'
import { isUuid } from '#lib/uuid.ts'
import type { Actions, PageServerLoad } from './$types'

const notices = new Map([
  ['added', 'Image added.'],
  ['updated', 'Alt text saved.'],
  ['cover', 'Cover image selected.'],
  ['removed', 'Image removed.'],
  ['ordered', 'Image order saved.'],
])

function requireRecipeId(id: string) {
  if (!isUuid(id)) error(404, 'Recipe gallery not found.')
  return id
}

function readGalleryChange(form: FormData) {
  const kind = form.get('intent')
  const description = form.get('altText')
  const altText = typeof description === 'string' ? description.trim() : ''
  if (kind === galleryActions.upload) {
    const file = form.get('image')
    return file instanceof File ? { kind, file, altText } : undefined
  }

  const imageId = form.get('imageId')
  if (typeof imageId !== 'string' || !isUuid(imageId)) return
  if (kind === galleryActions.describe) return { kind, imageId, altText }
  if (kind === galleryActions.cover || kind === galleryActions.remove)
    return { kind, imageId }
  if (kind === galleryActions.moveUp || kind === galleryActions.moveDown) {
    const value = form.get('position')
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return
    return { kind, imageId, position: Number(value) }
  }
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const actor = requireRecipeActor(locals.user)
  const gallery = await readRecipeGallery(db, actor, requireRecipeId(params.id))
  if (!gallery) error(404, 'Recipe gallery not found.')
  return {
    ...gallery,
    notice: notices.get(url.searchParams.get('notice') ?? ''),
    noticeImageId: gallery.images.find(
      ({ id }) => id === url.searchParams.get('image'),
    )?.id,
  }
}

export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const actor = requireRecipeActor(locals.user)
    const recipeId = requireRecipeId(params.id)
    if (
      Number(request.headers.get('content-length')) > recipeImageRequestBytes
    ) {
      return fail(413, { message: recipeImageSizeMessage })
    }
    const change = readGalleryChange(await request.formData())
    if (!change)
      return fail(400, { message: 'Choose an image and a gallery action.' })
    const result = await changeRecipeGallery(db, actor, recipeId, change)
    if (result.status === 'missing') error(404, 'Recipe or image not found.')
    if (result.status === 'invalid-image')
      return fail(400, { message: result.message })
    if (result.status === 'full')
      return fail(400, {
        message: `A recipe can have up to ${maxRecipeImages} images.`,
      })
    if (result.status === 'stale')
      return fail(409, {
        message: 'The image order changed. Review it before moving the image.',
      })
    const imageId =
      result.status === 'removed'
        ? result.neighborId
        : 'imageId' in change
          ? change.imageId
          : undefined
    const query = new URLSearchParams({ notice: result.status })
    if (imageId) query.set('image', imageId)
    const anchor = imageId
      ? `#image-${imageId}`
      : result.status === 'removed'
        ? '#upload-image'
        : ''
    redirect(303, `${recipeGalleryHref(recipeId)}?${query}${anchor}`)
  },
}
