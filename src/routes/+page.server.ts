import { db } from '#lib/server/db/index.ts';
import { landingPageRecipes } from '#lib/server/recipes/published.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => landingPageRecipes(db);
