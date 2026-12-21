<script lang="ts">
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const recipe = $derived(data.recipe);

  function ingredientText({ name, kind, amount, unit }: typeof recipe.ingredients[number]) {
    if (kind === 'qualitative') return `${name} ${amount}`;
    return [amount, unit, name].filter(Boolean).join(' ');
  }
</script>

<svelte:head>
  <title>{recipe.title} · Disher</title>
</svelte:head>

<article class="form-panel">
  <header>
    <p class="category">{recipe.categoryName}</p>
    <h1>{recipe.title}</h1>
    {#if data.editHref}
      <a href={data.editHref} data-sveltekit-preload-data="false">Edit recipe</a>
    {/if}
    {#if recipe.description}
      <p class="recipe-text">{recipe.description}</p>
    {/if}
    {#if recipe.yield || recipe.prepMinutes !== null || recipe.cookMinutes !== null}
      <dl>
        {#if recipe.yield}
          <div><dt>Yield</dt><dd>{recipe.yield}</dd></div>
        {/if}
        {#if recipe.prepMinutes !== null}
          <div><dt>Prep time</dt><dd>{recipe.prepMinutes} min</dd></div>
        {/if}
        {#if recipe.cookMinutes !== null}
          <div><dt>Cook time</dt><dd>{recipe.cookMinutes} min</dd></div>
        {/if}
      </dl>
    {/if}
  </header>

  <section aria-labelledby="ingredients-heading">
    <h2 id="ingredients-heading">Ingredients</h2>
    <ul>
      {#each recipe.ingredients as ingredient}
        <li class="recipe-text">{ingredientText(ingredient)}</li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="steps-heading">
    <h2 id="steps-heading">Preparation steps</h2>
    <ol>
      {#each recipe.steps as step}
        <li class="recipe-text">{step}</li>
      {/each}
    </ol>
  </section>
</article>

<style>
  .category {
    margin-block: 0 var(--space-small);
  }

  .recipe-text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  section {
    margin-block-start: var(--space-large);
    padding-block-start: var(--space-medium);
    border-block-start: var(--border-width) solid var(--color-border);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-recipe-section);
  }

  ul, ol {
    margin-block: var(--space-small) 0;
    padding-inline-start: var(--space-large);
  }

  li + li {
    margin-block-start: var(--space-small);
  }

  dl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-medium);
    overflow-wrap: anywhere;
  }

  dt {
    font-weight: var(--weight-emphasis);
  }

  dd {
    margin: 0;
  }
</style>
