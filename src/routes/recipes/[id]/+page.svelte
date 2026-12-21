<script lang="ts">
  import { imageVariants, recipeImageHref, selectCoverImage } from '#lib/recipes/images.ts';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const recipe = $derived(data.recipe);
  const cover = $derived(selectCoverImage(recipe.images));
  const ungrouped = $derived(recipe.ingredients.filter(({ groupPosition }) => groupPosition === null));
  const groups = $derived(recipe.ingredientGroups.map((name, position) => ({
    name, position, ingredients: recipe.ingredients.filter(({ groupPosition }) => groupPosition === position)
  })).filter(({ name, ingredients }) => name && ingredients.length));

  function ingredientText({ name, kind, amount, unit }: typeof recipe.ingredients[number]) {
    if (kind === 'qualitative') return `${name} ${amount}`;
    return [amount, unit, name].filter(Boolean).join(' ');
  }
</script>

{#snippet ingredientList(ingredients: typeof recipe.ingredients)}
  <ul>
    {#each ingredients as ingredient}
      <li class="recipe-text">{ingredientText(ingredient)}</li>
    {/each}
  </ul>
{/snippet}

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
    {#if cover}
      <img class="recipe-hero" src={recipeImageHref(data.recipeId, cover.id, imageVariants.display)} alt={cover.altText} />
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

  {#if recipe.images.length}
    <section aria-labelledby="gallery-heading">
      <h2 id="gallery-heading">Recipe gallery</h2>
      <ul class="gallery">
        {#each recipe.images as image, index (image.id)}
          <li>
            <a href={recipeImageHref(data.recipeId, image.id, imageVariants.display)}
              aria-label={image.altText ? `View ${image.altText}` : `View image ${index + 1}`}>
              <img src={recipeImageHref(data.recipeId, image.id, imageVariants.thumbnail)} alt="" loading="lazy" />
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section aria-labelledby="ingredients-heading">
    <h2 id="ingredients-heading">Ingredients</h2>
    {#if ungrouped.length}{@render ingredientList(ungrouped)}{/if}
    {#each groups as group (group.position)}
      <h3>{group.name}</h3>
      {@render ingredientList(group.ingredients)}
    {/each}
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

  .recipe-hero {
    display: block;
    inline-size: 100%;
    block-size: auto;
    margin-block-start: var(--space-medium);
    border-radius: var(--radius-control);
  }

  .gallery {
    --gallery-thumbnail-width: 6rem;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--space-small);
    padding: 0;
    list-style: none;
  }

  .gallery li {
    margin: 0;
  }

  .gallery img {
    display: block;
    max-inline-size: var(--gallery-thumbnail-width);
    block-size: auto;
    border-radius: var(--radius-control);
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

  h3 {
    margin-block: var(--space-medium) 0;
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
