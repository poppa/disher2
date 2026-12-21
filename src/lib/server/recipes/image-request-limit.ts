import { recipeImageRequestBytes } from '#lib/recipes/images.ts';

process.env.BODY_SIZE_LIMIT ??= String(recipeImageRequestBytes);
