<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import Pin from '@lucide/svelte/icons/pin'
  import PinOff from '@lucide/svelte/icons/pin-off'
  import CookingPot from '@lucide/svelte/icons/cooking-pot'
  import Heart from '@lucide/svelte/icons/heart'
  import Timer from '@lucide/svelte/icons/timer'
  import Utensils from '@lucide/svelte/icons/utensils'
  import { enhanceForm } from '#lib/forms.ts'
  import { refreshAll } from '$app/navigation'
  import {
    recipeEngagementAnchor,
    recipeEngagementIntents,
    recipeFavoriteAnchor,
  } from '#lib/recipes/engagement.ts'
  import { browseRecipesHref, favoritesPath } from '#lib/recipes/links.ts'
  import {
    defaultPromotionPriority,
    maximumPromotionPriority,
    minimumPromotionPriority,
    promotionAnchor,
    promotionIntents,
  } from '#lib/recipes/promotions.ts'
  import PreparationSteps from '#lib/recipes/PreparationSteps.svelte'
  import RecipeGallery from '#lib/recipes/RecipeGallery.svelte'
  import RatingSummary from '#lib/recipes/RatingSummary.svelte'
  import RatingPicker from '#lib/recipes/RatingPicker.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
  let prioritySavedFor = $state<string>()
  const recipe = $derived(data.recipe)
  const hasGallery = $derived(recipe.images.length > 0)
  const choices = $derived(data.personalChoices)
  const featured = $derived(data.promotion?.priority != null)
  const ungrouped = $derived(
    recipe.ingredients.filter(({ groupPosition }) => groupPosition === null),
  )
  const groups = $derived(
    recipe.ingredientGroups
      .map((name, position) => ({
        name,
        position,
        ingredients: recipe.ingredients.filter(
          ({ groupPosition }) => groupPosition === position,
        ),
      }))
      .filter(({ name, ingredients }) => name && ingredients.length),
  )

  // Keep the reader's place when saving, but follow redirects if the slug changed.
  function enhanceReaderAction(form: HTMLFormElement) {
    return enhanceForm(form, (destination, submitted) => {
      if (destination.pathname !== window.location.pathname) return
      if (destination.hash !== `#${promotionAnchor}`) return refreshAll()

      const updating =
        featured && submitted.get('intent') === promotionIntents.save
      return refreshAll().then(() => {
        prioritySavedFor = updating ? data.recipeId : undefined
      })
    })
  }

  function ingredientText({
    name,
    kind,
    amount,
    unit,
  }: (typeof recipe.ingredients)[number]) {
    return kind === 'qualitative'
      ? `${name} ${amount}`
      : [amount, unit, name].filter(Boolean).join(' ')
  }
</script>

{#snippet ingredientList(ingredients: typeof recipe.ingredients)}
  <ul>
    {#each ingredients as ingredient, position (position)}
      <li class="recipe-text">
        {ingredientText(ingredient)}{ingredient.annotation
          ? ` (${ingredient.annotation})`
          : ''}
      </li>
    {/each}
  </ul>
{/snippet}

<svelte:head>
  <title>{recipe.title} · Disher</title>
</svelte:head>

<article class="form-panel">
  <header class={{ 'with-cover': hasGallery }}>
    <div>
      <p class="category">{recipe.categoryName}</p>
      <h1>{recipe.title}</h1>
      <RatingSummary summary={recipe.ratingSummary} />
      {#if data.editHref}
        <a href={data.editHref} data-sveltekit-preload-data="false">
          Edit recipe
        </a>
      {/if}
      {#if recipe.description}
        <p class="recipe-text">{recipe.description}</p>
      {/if}
      {#if recipe.tags.length}
        <ul class="recipe-tags" aria-label="Recipe tags">
          {#each recipe.tags as tag (tag.key)}
            <li>
              <a href={browseRecipesHref({ tagKey: tag.key })}>{tag.name}</a>
            </li>
          {/each}
        </ul>
      {/if}
      {#if recipe.yield || recipe.prepMinutes !== null || recipe.cookMinutes !== null}
        <dl>
          {#if recipe.yield}
            <div>
              <dt><Utensils /> Yield</dt>
              <dd>{recipe.yield}</dd>
            </div>
          {/if}
          {#if recipe.prepMinutes !== null}
            <div>
              <dt><Timer /> Prep time</dt>
              <dd>{recipe.prepMinutes} min</dd>
            </div>
          {/if}
          {#if recipe.cookMinutes !== null}
            <div>
              <dt><CookingPot /> Cook time</dt>
              <dd>{recipe.cookMinutes} min</dd>
            </div>
          {/if}
        </dl>
      {/if}
      {#if choices}
        <form
          class="favorite-actions"
          method="POST"
          {@attach enhanceReaderAction}
        >
          <button
            id={recipeFavoriteAnchor}
            class="with-icon"
            name="intent"
            value={choices.favorite
              ? recipeEngagementIntents.unfavorite
              : recipeEngagementIntents.favorite}
            title={choices.favorite
              ? 'Remove from Favorites'
              : 'Save to Favorites'}
            aria-pressed={choices.favorite}
          >
            <Heart fill={choices.favorite ? 'currentColor' : 'none'} />
            {choices.favorite ? 'Saved' : 'Save'}
          </button>
          <a href={favoritesPath} data-sveltekit-preload-data="false">
            View Favorites
          </a>
        </form>
      {/if}
    </div>

    {#if hasGallery}
      {#key data.recipeId}
        <RecipeGallery recipeId={data.recipeId} images={recipe.images} />
      {/key}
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
      {#key data.recipeId}
        <PreparationSteps steps={recipe.steps} />
      {/key}
    </section>
  </div>

  {#if choices}
    <div class="reader-actions">
      <section id={recipeEngagementAnchor} aria-label="Ratings">
        {#key data.recipeId}
          <RatingPicker saved={choices.rating} />
        {/key}
        {#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
      </section>

      {#if data.promotion}
        <section id={promotionAnchor} aria-labelledby="promotion-heading">
          <h2 id="promotion-heading">
            {featured
              ? 'Featured on the landing page'
              : 'Feature on the landing page'}
          </h2>
          <form class="promotion" method="POST" {@attach enhanceReaderAction}>
            <label for="promotion-priority">Priority</label>
            <input
              id="promotion-priority"
              aria-label="Promotion priority"
              oninput={() => (prioritySavedFor = undefined)}
              name="priority"
              type="number"
              required
              min={minimumPromotionPriority}
              max={maximumPromotionPriority}
              value={data.promotion.priority ?? defaultPromotionPriority}
            />
            <button
              class="with-icon"
              name="intent"
              value={promotionIntents.save}
              aria-label={featured ? 'Update priority' : 'Promote recipe'}
            >
              {#if featured}<Check /> Update{:else}<Pin /> Promote{/if}
            </button>
            {#if featured}
              <button
                class="remove"
                name="intent"
                value={promotionIntents.remove}
                title="Remove promotion"
                aria-label="Remove promotion"
                formnovalidate
              >
                <PinOff /> <span>Remove</span>
              </button>
              {#if prioritySavedFor === data.recipeId}
                <span role="status">Priority updated.</span>
              {/if}
            {/if}
          </form>
          {#if form?.promotionError}<p class="error" role="alert">
              {form.promotionError}
            </p>{/if}
        </section>
      {/if}
    </div>
  {/if}
</article>

<style>
  article {
    --panel-width: 100%;
    --reading-gap: clamp(1.5rem, 4vw, 3.5rem);
  }

  article,
  .with-cover,
  .instructions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--reading-gap);
  }

  .instructions,
  .reader-actions {
    border-block-start: var(--border-width) solid var(--color-divider);
  }

  .instructions {
    --reading-size: 1.125rem;
    --reading-leading: 1.65;
    padding-block-start: var(--reading-gap);
    font-size: var(--reading-size);
    line-height: var(--reading-leading);
  }

  .reader-actions {
    --action-size: 0.9375rem;
    --action-icon: 1.125rem;
    --action-column: 22rem;
    --actions-bleed: calc(-1 * var(--card-padding));
    --actions-tint: 7%;
    --actions-background: color-mix(
      in srgb,
      var(--color-primary) var(--actions-tint),
      var(--color-surface)
    );
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-large) var(--reading-gap);
    margin-inline: var(--actions-bleed);
    margin-block-end: var(--actions-bleed);
    padding: var(--space-large) var(--card-padding);
    border-end-start-radius: inherit;
    border-end-end-radius: inherit;
    background: var(--actions-background);
  }

  @media (min-width: 64rem) {
    .instructions,
    .reader-actions {
      --ingredient-column: minmax(0, 2fr);
      --steps-column: minmax(0, 3fr);
      display: grid;
      grid-template-columns: var(--ingredient-column) var(--steps-column);
    }

    .with-cover {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  header h1 {
    margin-block-end: var(--space-medium);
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

  .reader-actions section {
    flex: 1 1 var(--action-column);
  }

  form.promotion {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-small);
    font-size: var(--action-size);
    margin-block-start: var(--space-small);
  }

  .promotion [role='status'] {
    color: var(--color-accent);
  }

  .promotion input {
    --priority-width: 4.75rem;
    padding: var(--space-small);
    inline-size: var(--priority-width);
    font-size: var(--font-size-body);
  }

  .promotion .with-icon {
    --icon-size: var(--action-icon);
    inline-size: fit-content;
    padding: var(--space-small);
    color: var(--color-primary-hover);
    background: var(--color-surface);
  }

  .promotion .with-icon:hover {
    color: var(--color-on-primary);
    background: var(--color-primary-hover);
  }

  .reader-actions :global(button.remove:not([hidden])) {
    --icon-size: var(--action-icon);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-small);
    inline-size: fit-content;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-muted);
    font-size: var(--action-size);
  }

  .reader-actions :global(button.remove:hover) {
    color: var(--color-error);
    text-decoration: underline;
  }

  @media (width < 24rem) {
    .reader-actions {
      --font-size-recipe-section: 1.125rem;
    }

    .promotion .with-icon :global(svg),
    .reader-actions :global(button.remove span) {
      display: none;
    }
  }

  form.favorite-actions {
    --favorite-text-size: 0.9375rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-medium);
    margin-block-start: var(--space-medium);
    font-size: var(--favorite-text-size);
  }

  .favorite-actions button {
    --favorite-button-width: 5em;
    inline-size: fit-content;
    min-inline-size: var(--favorite-button-width);
    justify-content: flex-start;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-primary);
  }

  .favorite-actions button:hover {
    color: var(--color-primary-hover);
    text-decoration: underline;
  }

  .favorite-actions a::before {
    content: '';
    block-size: var(--icon-size);
    margin-inline-end: var(--space-medium);
    border-inline-start: var(--border-width) solid var(--color-divider);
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

  ul {
    margin-block: var(--space-small) 0;
    padding-inline-start: var(--space-large);
  }

  .instructions li + li {
    margin-block-start: var(--space-small);
  }

  dl {
    --metadata-divider-tint: 22%;
    --metadata-divider: color-mix(
      in srgb,
      var(--color-accent) var(--metadata-divider-tint),
      transparent
    );
    --metadata-column-width: 12rem;
    --metadata-gap: 0.25rem;
    margin-block: var(--space-medium) 0;
    display: flex;
    inline-size: fit-content;
    max-inline-size: 100%;
    padding-block: var(--space-medium);
    border-radius: var(--radius-control);
    background: var(--color-accent-surface);
    text-align: center;
    overflow-wrap: anywhere;
  }

  dl > div {
    inline-size: var(--metadata-column-width);
    padding-inline: var(--space-small);
  }

  dl > div + div {
    border-inline-start: var(--border-width) solid var(--metadata-divider);
  }

  dt {
    --label-size: 0.875rem;
    --icon-size: 1.125rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-small);
    font-size: var(--label-size);
    font-weight: var(--weight-emphasis);
    color: var(--color-accent);
  }

  dd {
    --value-size: 1.125rem;
    margin: var(--metadata-gap) 0 0;
    font-size: var(--value-size);
    font-variant-numeric: tabular-nums;
  }

  @media (width < 24rem) {
    dl {
      display: block;
      inline-size: auto;
      padding: var(--metadata-gap) var(--space-medium);
    }

    dl > div {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-medium);
      inline-size: auto;
      padding: var(--space-small) 0;
    }

    dl > div + div {
      border-inline-start: none;
      border-block-start: var(--border-width) solid var(--metadata-divider);
    }

    dt {
      flex-shrink: 0;
    }

    dd {
      margin: 0;
      text-align: end;
    }
  }
</style>
