<script lang="ts">
  import { publicRecipeHref } from '#lib/recipes/links.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Favorites · Disher</title>
</svelte:head>

<section class="form-panel" aria-labelledby="favorites-heading">
  <h1 id="favorites-heading">Favorites</h1>
  {#if data.recipes.length}
    <ul>
      {#each data.recipes as recipe (recipe.id)}
        <li>
          <a href={publicRecipeHref(recipe.slug ?? recipe.id)}>
            {recipe.title}
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <p>No favorite recipes yet.</p>
  {/if}
</section>

<style>
  ul {
    padding-inline-start: var(--space-large);
    overflow-wrap: anywhere;
  }

  li + li {
    margin-block-start: var(--space-small);
  }
</style>
