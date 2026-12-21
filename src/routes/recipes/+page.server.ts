import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { browsePublishedRecipes } from '#lib/server/recipes/published.ts';
import { isUuid } from '#lib/uuid.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  const search = (url.searchParams.get('q') ?? '').replaceAll('\0', '').trim();
  const categoryId = url.searchParams.get('category')?.toLowerCase() || null;
  if (categoryId && !isUuid(categoryId)) error(404, 'Category not found.');

  const catalog = await browsePublishedRecipes(db, { search, categoryId });
  if (!catalog) error(404, 'Category not found.');
  return { search, ...catalog };
};
