<script lang="ts">
  import { recipeStates } from '#lib/recipes/draft.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Recipe drafts · Disher</title>
</svelte:head>

{#snippet recipeList(recipes: typeof data.drafts)}
  <ul>
    {#each recipes as recipe (recipe.id)}
      <li>
        <a href={recipe.state === recipeStates.draft ? `/recipes/drafts/${recipe.id}` : `/recipes/${recipe.id}/edit`}>
          {recipe.title || 'Untitled draft'}
        </a>
        {#if data.showOwner}
          <span class="owner">{recipe.ownerEmail}</span>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="form-panel recipe-management">
  <section aria-labelledby="draft-heading">
    <header>
      <h1 id="draft-heading">Recipe drafts</h1>
      <a href="/recipes/drafts/new">New draft</a>
    </header>
    {#if data.draftDeleted}
      <p role="status">Draft deleted.</p>
    {/if}
    {#if data.drafts.length}
      {@render recipeList(data.drafts)}
    {:else}
      <p>Start a draft to save a recipe in progress.</p>
    {/if}
  </section>

  <section class="published" aria-labelledby="published-heading">
    <h2 id="published-heading">Published recipes</h2>
    {#if data.published.length}
      {@render recipeList(data.published)}
    {:else}
      <p>No published recipes yet.</p>
    {/if}
  </section>
</div>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-small) var(--space-medium);
  }

  ul {
    margin-block-end: 0;
    padding-inline-start: var(--space-large);
    overflow-wrap: anywhere;
  }

  li + li {
    margin-block-start: var(--space-small);
  }

  .published {
    margin-block-start: var(--space-large);
    padding-block-start: var(--space-medium);
    border-block-start: var(--border-width) solid var(--color-border);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-recipe-section);
  }

  .owner {
    display: block;
    color: var(--color-muted);
  }
</style>
