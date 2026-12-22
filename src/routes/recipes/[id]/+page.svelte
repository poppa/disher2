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
  <header class={{ 'with-cover': cover }}>
    <div>
      <p class="category">{recipe.categoryName}</p>
      <h1>{recipe.title}</h1>
      {#if data.editHref}
        <a href={data.editHref} data-sveltekit-preload-data="false">Edit recipe</a>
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
    </div>

    {#if cover}
      <section aria-label="Recipe gallery">
        <img class="recipe-hero" src={recipeImageHref(data.recipeId, cover.id, imageVariants.display)} alt={cover.altText} />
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
  </header>

  <div class="instructions">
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
  </div>

  <div class="reader-actions">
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
  </div>
</article>

<style>
  article {
    --panel-width: 100%;
    --reading-gap: clamp(1.5rem, 4vw, 3.5rem);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--reading-gap);
  }

  .instructions, .reader-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--reading-gap);
    padding-block-start: var(--reading-gap);
    border-block-start: var(--border-width) solid var(--color-divider);
  }

  .instructions {
    --reading-size: 1.125rem;
    --reading-leading: 1.65;
    font-size: var(--reading-size);
    line-height: var(--reading-leading);
  }

  @media (min-width: 64rem) {
    .instructions {
      --ingredient-column: minmax(0, 2fr);
      --steps-column: minmax(0, 3fr);
      grid-template-columns: var(--ingredient-column) var(--steps-column);
    }

    .reader-actions {
      grid-template-columns: 1fr 1fr;
    }
  }

  .category {
    margin-block: 0 var(--space-small);
    color: var(--color-primary);
    font-weight: var(--weight-emphasis);
  }

  .recipe-text {
    white-space: pre-wrap;
  }

  li::marker {
    color: var(--color-primary);
    font-weight: bold;
  }

  @media (min-width: 64rem) {
    .with-cover {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--reading-gap);
    }
  }

  @media (width < 64rem) {
    .with-cover section {
      margin-block-start: var(--space-large);
    }
  }

  .recipe-hero {
    --cover-limit: min(60vh, 30rem);
    display: block;
    margin-inline: auto;
    max-inline-size: 100%;
    max-block-size: var(--cover-limit);
    border-radius: var(--radius-control);
  }

  .gallery {
    --gallery-thumbnail-width: 5rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-small);
    padding: 0;
    margin-block: var(--space-medium) 0;
    list-style: none;
  }

  .gallery img {
    inline-size: var(--gallery-thumbnail-width);
    block-size: var(--gallery-thumbnail-width);
    object-fit: cover;
    border-radius: var(--radius-control);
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

  @media (min-width: 40rem) {
    .recipe-actions button,
    .favorite-actions button {
      inline-size: fit-content;
    }
  }

  .favorite-actions {
    margin-block-start: var(--space-medium);
    justify-items: start;
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-recipe-section);
  }

  .instructions h2 {
    --reading-heading: clamp(1.5rem, 3vw, 2rem);
    font-size: var(--reading-heading);
  }

  h3 {
    margin-block: var(--space-medium) 0;
  }

  ul, ol {
    margin-block: var(--space-small) 0;
    padding-inline-start: var(--space-large);
  }

  .instructions li + li {
    margin-block-start: var(--space-small);
  }

  dl {
    margin-block: var(--space-medium) 0;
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
