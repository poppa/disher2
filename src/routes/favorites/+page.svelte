<script lang="ts">
  import RecipePreviews from '#lib/recipes/RecipePreviews.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Favorites · Disher</title>
</svelte:head>

<section
  aria-labelledby="favorites-heading"
  data-sveltekit-preload-data="false"
>
  <h1 id="favorites-heading">Favorites</h1>
  {#if data.recipes.length}
    <RecipePreviews recipes={data.recipes} />
  {:else}
    <p>No favorite recipes yet.</p>
  {/if}
</section>

<style>
  h1 {
    margin-block: 0 var(--space-large);
    font-size: var(--font-size-heading);
  }
</style>
