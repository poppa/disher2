<script lang="ts">
  import { imageVariants, recipeImageHref } from '#lib/recipes/images.ts';
  import { publicRecipeHref } from '#lib/recipes/links.ts';
  import type { RecipePreview } from '#lib/server/recipes/published.ts';

  let { recipes }: { recipes: RecipePreview[] } = $props();
</script>

<ul>
  {#each recipes as recipe (recipe.id)}
    <li>
      {#if recipe.coverImageId}
        <img class="recipe-thumbnail" src={recipeImageHref(recipe.id, recipe.coverImageId, imageVariants.thumbnail)}
          alt={recipe.coverAltText ?? ''} loading="lazy" />
      {/if}
      <a href={publicRecipeHref(recipe.slug ?? recipe.id)}>{recipe.title}</a>
      <span class="category">{recipe.categoryName}</span>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    padding-block: var(--space-small);
    border-block-start: var(--border-width) solid var(--color-border);
    overflow-wrap: anywhere;
    display: flow-root;
  }

  .recipe-thumbnail {
    --listing-thumbnail-width: 5rem;
    float: inline-start;
    inline-size: var(--listing-thumbnail-width);
    block-size: var(--listing-thumbnail-width);
    object-fit: cover;
    margin-inline-end: var(--space-medium);
    border-radius: var(--radius-control);
  }

  li a {
    font-weight: var(--weight-emphasis);
  }

  .category {
    display: block;
    color: var(--color-muted);
  }
</style>
