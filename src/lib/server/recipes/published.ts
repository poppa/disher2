import { and, asc, eq, inArray, or, sql } from 'drizzle-orm';
import { recipeStates } from '#lib/recipes/draft.ts';
import { isUuid } from '#lib/uuid.ts';
import { listCategories } from '../categories/manage.ts';
import { categoryBranchIds, categoryTree, findCategoryBranch } from '../categories/tree.ts';
import type { Database } from '../db/connect.ts';
import { category, recipe, recipeImage, recipeSlug } from '../db/schema.ts';
import { readRecipeContent } from './content.ts';
import { listRecipeImages } from './gallery.ts';

const isPublished = eq(recipe.state, recipeStates.published);

function recipeTitleMatches(search: string) {
  // Some letters, such as the two lowercase forms of Greek sigma, only match in uppercase.
  return or(
    sql`strpos(lower(${recipe.title}), lower(${search})) > 0`,
    sql`strpos(upper(${recipe.title}), upper(${search})) > 0`
  );
}

export function browsePublishedRecipes(db: Database, filters: { search: string; categoryId: string | null }) {
  return db.transaction(async (tx) => {
    const { search, categoryId } = filters;
    const tree = categoryTree(await listCategories(tx));
    const selected = categoryId ? findCategoryBranch(tree, categoryId) : undefined;
    if (categoryId && !selected) return;

    const titleMatches = search ? recipeTitleMatches(search) : undefined;
    const categoryMatches = selected ? inArray(recipe.categoryId, categoryBranchIds(selected)) : undefined;
    const recipes = await tx.select({
      id: recipe.id,
      slug: recipe.slug,
      title: recipe.title,
      categoryName: category.name,
      coverImageId: recipeImage.id,
      coverAltText: recipeImage.altText
    }).from(recipe).innerJoin(category, eq(recipe.categoryId, category.id))
      .leftJoin(recipeImage, eq(recipeImage.id, sql`(
        select ${recipeImage.id} from ${recipeImage} where ${recipeImage.recipeId} = ${recipe.id}
        order by ${recipeImage.isCover} desc, ${recipeImage.position}, ${recipeImage.id} limit 1
      )`))
      .where(and(isPublished, titleMatches, categoryMatches))
      .orderBy(sql`lower(${recipe.title})`, asc(recipe.id));

    const selectedCategory = selected ? { id: selected.id, name: selected.name } : null;
    return { tree, selectedCategory, recipes };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

export function readPublishedRecipe(db: Database, reference: string) {
  return db.transaction(async (tx) => {
    const target = isUuid(reference) ? eq(recipe.id, reference)
      : inArray(recipe.id, tx.select({ id: recipeSlug.recipeId }).from(recipeSlug).where(eq(recipeSlug.slug, reference)));
    const [details] = await tx.select({
      id: recipe.id,
      slug: recipe.slug,
      ownerId: recipe.ownerId,
      title: recipe.title,
      description: recipe.description,
      yield: recipe.yield,
      prepMinutes: recipe.prepMinutes,
      cookMinutes: recipe.cookMinutes,
      categoryName: category.name
    }).from(recipe).innerJoin(category, eq(recipe.categoryId, category.id))
      .where(and(target, isPublished));
    if (!details) return;

    const content = await readRecipeContent(tx, details.id);
    const images = await listRecipeImages(tx, details.id);
    return { ...details, ...content, images };
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}
