import { db } from '#lib/server/db/index.ts';
import { requireSignedInUserId } from '#lib/server/recipes/access.ts';
import { listDrafts } from '#lib/server/recipes/drafts.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const ownerId = requireSignedInUserId(locals.user);
  return { drafts: await listDrafts(db, ownerId) };
};
