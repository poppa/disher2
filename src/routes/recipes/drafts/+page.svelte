<script lang="ts">
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Recipe drafts · Disher</title>
</svelte:head>

<section class="form-panel" aria-labelledby="draft-heading">
  <header>
    <h1 id="draft-heading">Recipe drafts</h1>
    <a href="/recipes/drafts/new">New draft</a>
  </header>
  {#if data.drafts.length}
    <ul>
      {#each data.drafts as draft (draft.id)}
        <li><a href={`/recipes/drafts/${draft.id}`}>{draft.title || 'Untitled draft'}</a></li>
      {/each}
    </ul>
  {:else}
    <p>Start a draft to save a recipe in progress.</p>
  {/if}
</section>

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
</style>
