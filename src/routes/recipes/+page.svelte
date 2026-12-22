<script lang="ts">
  import CategoryTree from '#lib/categories/CategoryTree.svelte'
  import RecipePreviews from '#lib/recipes/RecipePreviews.svelte'
  import {
    browseRecipesHref,
    publicRecipesPath,
    recipeBrowseParams,
  } from '#lib/recipes/links.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const filters = $derived({
    search: data.search,
    tagKey: data.tagKey,
    categoryId: data.selectedCategory?.id,
  })
</script>

<svelte:head>
  <title>Browse recipes · Disher</title>
</svelte:head>

<div data-sveltekit-preload-data="false">
  <h1>Browse recipes</h1>

  <form
    method="GET"
    action={publicRecipesPath}
    role="search"
    aria-label="Recipe search"
  >
    {#if data.selectedCategory}
      <input
        type="hidden"
        name={recipeBrowseParams.category}
        value={data.selectedCategory.id}
      />
    {/if}
    {#if data.tagKey}
      <input type="hidden" name={recipeBrowseParams.tag} value={data.tagKey} />
    {/if}
    <input
      aria-label="Search by title"
      placeholder="Search by title"
      name={recipeBrowseParams.title}
      type="search"
      value={data.search}
    />
    <button>Search</button>
  </form>

  {#if data.search || data.tagKey || data.selectedCategory}
    <ul class="filters" aria-label="Active filters">
      {#if data.search}
        <li>
          <a href={browseRecipesHref({ ...filters, search: undefined })}>
            Clear search
          </a>
        </li>
      {/if}
      {#if data.selectedCategory}
        <li>
          <span><strong>Category</strong> {data.selectedCategory.label}</span>
          <a
            href={browseRecipesHref({ ...filters, categoryId: undefined })}
            aria-label="Clear category filter"
          >
            ×
          </a>
        </li>
      {/if}
      {#if data.tagKey}
        <li>
          <span>
            <strong>Tag</strong>
            {data.selectedTag?.name ?? data.tagKey}
          </span>
          <a
            href={browseRecipesHref({ ...filters, tagKey: undefined })}
            aria-label="Clear tag filter"
          >
            ×
          </a>
        </li>
      {/if}
    </ul>
  {/if}

  {#if data.tree.length}
    <details>
      <summary>Categories</summary>
      <nav aria-label="Recipe categories">
        <a
          href={browseRecipesHref({ ...filters, categoryId: undefined })}
          aria-current={data.selectedCategory ? undefined : 'page'}
        >
          All categories
        </a>
        <CategoryTree
          nodes={data.tree}
          selectedId={data.selectedCategory?.id}
          hrefFor={(categoryId) =>
            browseRecipesHref({ ...filters, categoryId })}
        />
      </nav>
    </details>
  {/if}

  <section class="results" aria-labelledby="results-heading">
    <h2 id="results-heading">Published recipes</h2>
    {#if data.recipes.length}
      <RecipePreviews recipes={data.recipes} />
    {:else if data.tagKey}
      <p>No published recipes match your filters.</p>
    {:else if data.search}
      <p>No published recipes match your search.</p>
    {:else if data.selectedCategory}
      <p>No published recipes in {data.selectedCategory.label} yet.</p>
    {:else}
      <p>No published recipes yet.</p>
    {/if}
  </section>
</div>

<style>
  h1 {
    margin: 0;
    font-size: var(--font-size-heading);
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-small);
    margin-block-start: var(--space-large);
  }

  button {
    padding-inline: var(--space-large);
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small);
    list-style: none;
    padding: 0;
    margin-block: var(--space-medium) 0;
  }

  .filters li {
    display: flex;
    align-items: center;
    padding-inline-start: var(--space-medium);
    border: var(--border-width) solid var(--color-divider);
    border-radius: var(--radius-control);
    background: var(--color-surface);
  }

  .filters a {
    flex-shrink: 0;
    justify-content: center;
  }

  .filters a:only-child {
    padding-inline-end: var(--space-medium);
  }

  .filters span + a {
    --filter-remove-size: 1.25rem;
    font-size: var(--filter-remove-size);
    text-decoration: none;
  }

  details {
    margin-block-start: var(--space-small);
  }

  summary,
  nav > a[aria-current='page'] {
    font-weight: var(--weight-emphasis);
  }

  summary {
    inline-size: fit-content;
    color: var(--color-accent);
  }

  nav {
    padding: var(--space-medium);
    background: var(--color-surface);
    border: var(--border-width) solid var(--color-divider);
    border-radius: var(--radius-panel);
  }

  .results {
    margin-block-start: var(--space-large);
  }

  h2 {
    margin-block: 0 var(--space-medium);
  }
</style>
