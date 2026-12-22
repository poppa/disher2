<script lang="ts">
  import CategoryTree from '#lib/categories/CategoryTree.svelte';
  import { imageVariants, recipeImageHref } from '#lib/recipes/images.ts';
  import { browseRecipesHref, publicRecipeHref, publicRecipesPath, recipeBrowseParams } from '#lib/recipes/links.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const filters = $derived({ search: data.search, tagKey: data.tagKey, categoryId: data.selectedCategory?.id });
</script>

<svelte:head>
  <title>Browse recipes · Disher</title>
</svelte:head>

<div class="form-panel" data-sveltekit-preload-data="false">
  <h1>Browse recipes</h1>

  {#if data.tagKey}
    <p>
      {#if data.selectedTag}<strong>Tag</strong> {data.selectedTag.name}{/if}
      <a href={browseRecipesHref({ ...filters, tagKey: undefined })}>Clear tag filter</a>
    </p>
  {/if}

  <form class="recipe-search" method="GET" action={publicRecipesPath} role="search" aria-label="Recipe search">
    {#if data.selectedCategory}
      <input type="hidden" name={recipeBrowseParams.category} value={data.selectedCategory.id} />
    {/if}
    {#if data.tagKey}
      <input type="hidden" name={recipeBrowseParams.tag} value={data.tagKey} />
    {/if}
    <label for="recipe-search">Search by title</label>
    <div class="search-fields">
      <input id="recipe-search" name={recipeBrowseParams.title} type="search" value={data.search} />
      <button>Search</button>
    </div>
    {#if data.search}
      <a href={browseRecipesHref({ ...filters, search: undefined })}>Clear search</a>
    {/if}
  </form>

  {#if data.tree.length}
    <nav class="categories" aria-label="Recipe categories">
      <h2>Categories</h2>
      <a href={browseRecipesHref({ ...filters, categoryId: undefined })} aria-current={data.selectedCategory ? undefined : 'page'}>
        All categories
      </a>
      <CategoryTree
        nodes={data.tree}
        selectedId={data.selectedCategory?.id}
        hrefFor={(categoryId) => browseRecipesHref({ ...filters, categoryId })}
      />
    </nav>
  {/if}

  <section class="results" aria-labelledby="results-heading">
    <h2 id="results-heading">Published recipes</h2>
    {#if data.recipes.length}
      <ul>
        {#each data.recipes as recipe (recipe.id)}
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
    {:else if data.tagKey}
      <p>No published recipes match your filters.</p>
    {:else if data.search}
      <p>No published recipes match your search.</p>
    {:else if data.selectedCategory}
      <p>No published recipes in {data.selectedCategory.name} yet.</p>
    {:else}
      <p>No published recipes yet.</p>
    {/if}
  </section>
</div>

<style>
  .results,
  .recipe-search,
  .categories {
    margin-block-start: var(--space-large);
  }

  .search-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-small);
  }

  .recipe-search a {
    justify-self: start;
  }

  .categories > a[aria-current='page'] {
    font-weight: var(--weight-emphasis);
  }

  h2 {
    margin-block: 0 var(--space-small);
    font-size: var(--font-size-recipe-section);
  }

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
