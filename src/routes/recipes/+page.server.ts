import { error } from '@sveltejs/kit'
import { recipeBrowseParams } from '#lib/recipes/links.ts'
import { recipeTagKey } from '#lib/recipes/tags.ts'
import { db } from '#lib/server/db/index.ts'
import { browsePublishedRecipes } from '#lib/server/recipes/published.ts'
import { isUuid } from '#lib/uuid.ts'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ url }) => {
  const search = (url.searchParams.get(recipeBrowseParams.title) ?? '')
    .replaceAll('\0', '')
    .trim()
  const categoryId =
    url.searchParams.get(recipeBrowseParams.category)?.toLowerCase() || null
  const tagKey = recipeTagKey(
    url.searchParams.get(recipeBrowseParams.tag) ?? '',
  )
  if (categoryId && !isUuid(categoryId)) error(404, 'Category not found.')

  const catalog = await browsePublishedRecipes(db, {
    search,
    categoryId,
    tagKey,
  })
  if (!catalog) error(404, 'Category not found.')
  return { search, tagKey, ...catalog }
}
