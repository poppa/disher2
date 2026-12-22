import { error, json } from '@sveltejs/kit';
import { maxRecipeTagLength, suggestRecipeTags } from '#lib/recipes/tags.ts';
import { db } from '#lib/server/db/index.ts';
import { listPublishedRecipeTags } from '#lib/server/recipes/tags.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url, setHeaders }) => {
  if (!locals.user) error(401, 'Sign in to find recipe tags.');
  setHeaders({ 'cache-control': 'private, no-store' });
  const query = url.searchParams.get('q') ?? '';
  if (!query.trim() || query.length > maxRecipeTagLength) return json([]);
  return json(suggestRecipeTags(query, await listPublishedRecipeTags(db)));
};
