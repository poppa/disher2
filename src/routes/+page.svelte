<script lang="ts">
  import RecipePreviews from '#lib/recipes/RecipePreviews.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Disher</title>
</svelte:head>

<div class="form-panel" data-sveltekit-preload-data="false">
  {#if data.featured.length}
    <section aria-labelledby="featured-heading">
      <h1 id="featured-heading">Featured recipes</h1>
      <RecipePreviews recipes={data.featured} />
    </section>
  {/if}
  {#if data.latest.length}
    <section aria-labelledby="latest-heading">
      <svelte:element this={data.featured.length ? 'h2' : 'h1'} id="latest-heading">Latest recipes</svelte:element>
      <RecipePreviews recipes={data.latest} />
    </section>
  {:else if !data.featured.length}
    <p>No published recipes yet.</p>
  {/if}
</div>

<style>
  section + section {
    margin-block-start: var(--space-large);
  }

  section :global(#latest-heading),
  #featured-heading {
    margin-block: 0 var(--space-medium);
    font: var(--font-size-heading) / var(--line-height-heading) var(--font-heading);
  }
</style>
