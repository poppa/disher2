<script lang="ts">
  import { recipeEngagementAnchor, recipeEngagementIntents } from '#lib/recipes/engagement.ts';
  import { imageVariants, recipeImageHref, selectCoverImage } from '#lib/recipes/images.ts';
  import { browseRecipesHref, favoritesPath } from '#lib/recipes/links.ts';
  import {
    defaultPromotionPriority, maximumPromotionPriority, minimumPromotionPriority, promotionAnchor, promotionIntents
  } from '#lib/recipes/promotions.ts';
  import { ratingMaximum, recipeRatingOptions } from '#lib/recipes/ratings.ts';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  const recipe = $derived(data.recipe);
  const cover = $derived(selectCoverImage(recipe.images));
  const choices = $derived(data.personalChoices);
  const featured = $derived(data.promotion?.priority != null);
  const ungrouped = $derived(recipe.ingredients.filter(({ groupPosition }) => groupPosition === null));
  const groups = $derived(recipe.ingredientGroups.map((name, position) => ({
    name, position, ingredients: recipe.ingredients.filter(({ groupPosition }) => groupPosition === position)
  })).filter(({ name, ingredients }) => name && ingredients.length));

  function ingredientText({ name, kind, amount, unit }: typeof recipe.ingredients[number]) {
    return kind === 'qualitative' ? `${name} ${amount}` : [amount, unit, name].filter(Boolean).join(' ');
  }
</script>

{#snippet ingredientList(ingredients: typeof recipe.ingredients)}
  <ul>
    {#each ingredients as ingredient}
      <li class="recipe-text">{ingredientText(ingredient)}{ingredient.annotation ? ` (${ingredient.annotation})` : ''}</li>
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
    {#if recipe.tags.length}
      <ul class="recipe-tags" aria-label="Recipe tags">
        {#each recipe.tags as tag (tag.key)}
          <li><a href={browseRecipesHref({ tagKey: tag.key })}>{tag.name}</a></li>
        {/each}
      </ul>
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

  {#if data.promotion}
    <section id={promotionAnchor} aria-labelledby="promotion-heading">
      <h2 id="promotion-heading">{featured ? 'Featured on the landing page' : 'Feature on the landing page'}</h2>
      {#if form?.promotionError}<p class="error" role="alert">{form.promotionError}</p>{/if}
      <form class="promotion" method="POST">
        <label for="promotion-priority">Promotion priority</label>
        <input id="promotion-priority" name="priority" type="number" required
          min={minimumPromotionPriority} max={maximumPromotionPriority}
          value={data.promotion.priority ?? defaultPromotionPriority} />
        <div class="recipe-actions">
          <button name="intent" value={promotionIntents.save}>{featured ? 'Update priority' : 'Promote recipe'}</button>
          {#if featured}
            <button name="intent" value={promotionIntents.remove} formnovalidate>Remove promotion</button>
          {/if}
        </div>
      </form>
    </section>
  {/if}

  <section id={recipeEngagementAnchor} aria-labelledby="ratings-heading">
    <h2 id="ratings-heading">Ratings</h2>
    <p>
      {#if recipe.ratingSummary.count}
        {recipe.ratingSummary.average} out of {ratingMaximum} · {recipe.ratingSummary.count}
        {recipe.ratingSummary.count === 1 ? 'rating' : 'ratings'}
      {:else}
        No ratings yet
      {/if}
    </p>
    {#if choices}
      {#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
      <form method="POST">
        <label for="recipe-rating">Your rating</label>
        <select id="recipe-rating" name="rating" required>
          <option value="" selected={choices.rating === null}>Choose a rating</option>
          {#each recipeRatingOptions as rating (rating)}
            <option value={rating} selected={rating === choices.rating}>{rating}</option>
          {/each}
        </select>
        <div class="recipe-actions">
          <button name="intent" value={recipeEngagementIntents.saveRating}>Save rating</button>
          {#if choices.rating !== null}
            <button name="intent" value={recipeEngagementIntents.removeRating} formnovalidate>Remove rating</button>
          {/if}
        </div>
      </form>
      <form class="favorite-actions" method="POST">
        <button name="intent" value={choices.favorite ? recipeEngagementIntents.unfavorite : recipeEngagementIntents.favorite}>
          {choices.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
        </button>
        <a href={favoritesPath} data-sveltekit-preload-data="false">View Favorites</a>
      </form>
    {/if}
  </section>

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

  .recipe-tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small) var(--space-medium);
    padding: 0;
    list-style: none;
    overflow-wrap: anywhere;
  }

  .recipe-tags li {
    margin: 0;
  }

  .promotion {
    margin-block-start: var(--space-medium);
  }

  .recipe-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small);
  }

  .recipe-actions button,
  .favorite-actions button {
    inline-size: fit-content;
  }

  .favorite-actions {
    margin-block-start: var(--space-medium);
    justify-items: start;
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
