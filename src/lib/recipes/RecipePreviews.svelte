<script lang="ts">
  import logo from '../../../graphics/logo-favicon.svg';
  import { imageVariants, recipeImageHref } from '#lib/recipes/images.ts';
  import { publicRecipeHref } from '#lib/recipes/links.ts';
  import type { RecipePreview } from '#lib/server/recipes/published.ts';

  let { recipes }: { recipes: RecipePreview[] } = $props();
</script>

<ul>
  {#each recipes as recipe (recipe.id)}
    <li>
      {#if recipe.coverImageId}
        <img class="cover" src={recipeImageHref(recipe.id, recipe.coverImageId, imageVariants.thumbnail)}
          alt={recipe.coverAltText ?? ''} loading="lazy" />
      {:else}
        <div class="cover placeholder"><img src={logo} alt="" /></div>
      {/if}
      <a href={publicRecipeHref(recipe.slug ?? recipe.id)}>{recipe.title}</a>
      <span class="category">{recipe.categoryName}</span>
    </li>
  {/each}
</ul>

<style>
  ul {
    --card-gap: clamp(1rem, 2.5vw, 1.75rem);
    --columns: 1;
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: var(--card-gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 40rem) {
    ul { --columns: 2; }
  }

  @media (min-width: 64rem) {
    ul { --columns: 3; }
  }

  li {
    --card-inset: clamp(1rem, 2vw, 1.375rem);
    position: relative;
    border-radius: var(--radius-panel);
    background: var(--color-surface);
    border: var(--border-width) solid var(--color-divider);
    padding-block-end: var(--card-inset);
  }

  li:hover {
    border-color: var(--color-accent);
  }

  .cover {
    --cover-ratio: 4 / 3;
    display: block;
    inline-size: 100%;
    aspect-ratio: var(--cover-ratio);
    object-fit: cover;
    border-start-start-radius: inherit;
    border-start-end-radius: inherit;
  }

  .placeholder {
    --placeholder-tint: 10%;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--brand-pink) var(--placeholder-tint), var(--color-surface));
  }

  .placeholder img {
    --symbol-width: 23%;
    --symbol-opacity: 0.4;
    inline-size: var(--symbol-width);
    opacity: var(--symbol-opacity);
  }

  a {
    --title-size: clamp(1.35rem, 2vw, 1.625rem);
    margin-block-start: var(--space-small);
    font: bold var(--title-size) / var(--line-height-heading) var(--font-heading);
    text-decoration: none;
  }

  /* Keep the title as the single link, with the entire card as its tap target. */
  a::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--radius-panel);
  }

  a:hover {
    text-decoration: underline;
  }

  a, .category {
    padding-inline: var(--card-inset);
  }

  .category {
    display: block;
    color: var(--color-muted);
  }
</style>
