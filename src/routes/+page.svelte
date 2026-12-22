<script lang="ts">
  import LandingPageHero from '#lib/recipes/LandingPageHero.svelte'
  import RecipePreviews from '#lib/recipes/RecipePreviews.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Disher</title>
</svelte:head>

<div data-sveltekit-preload-data="false">
  {#if data.hero}
    <LandingPageHero recipe={data.hero} />
  {/if}
  {#if data.moreFeatured.length}
    <section aria-labelledby="featured-heading">
      <h2 id="featured-heading">More featured recipes</h2>
      <RecipePreviews recipes={data.moreFeatured} />
    </section>
  {/if}
  {#if data.latest.length}
    <section aria-labelledby="latest-heading">
      <svelte:element this={data.hero ? 'h2' : 'h1'} id="latest-heading">
        Latest recipes
      </svelte:element>
      <RecipePreviews recipes={data.latest} />
    </section>
  {:else if !data.hero}
    <p>No published recipes yet.</p>
  {/if}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-section);
  }

  section :global(#latest-heading),
  #featured-heading {
    margin-block: 0 var(--space-large);
    font: var(--font-size-heading) / var(--line-height-heading)
      var(--font-heading);
  }
</style>
