import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { readPublishedRecipe } from '#lib/server/recipes/published.ts';
import { isUuid } from '#lib/uuid.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  if (!isUuid(params.id)) error(404, 'Recipe not found.');
  const recipe = await readPublishedRecipe(db, params.id);
  if (!recipe) error(404, 'Recipe not found.');
  return { recipe };
};
