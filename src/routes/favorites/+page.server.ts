import { redirect } from '@sveltejs/kit';
import { profilePath } from '#lib/navigation.ts';
import { db } from '#lib/server/db/index.ts';
import { listFavoriteRecipes } from '#lib/server/recipes/engagement.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.user) redirect(303, profilePath);
  setHeaders({ 'cache-control': 'private, no-store' });
  return { recipes: await listFavoriteRecipes(db, locals.user.id) };
};
