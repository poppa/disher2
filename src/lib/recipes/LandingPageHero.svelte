<script lang="ts">
  import logo from '../../../graphics/logo-favicon.svg'
  import type { LandingPageHero } from '#lib/server/recipes/published.ts'
  import { imageVariants, recipeImageHref } from './images.ts'
  import { publicRecipeHref } from './links.ts'
  import RatingSummary from './RatingSummary.svelte'

  let { recipe }: { recipe: LandingPageHero } = $props()
</script>

<section aria-label="Featured recipe">
  <a
    href={publicRecipeHref(recipe.slug ?? recipe.id)}
    aria-labelledby="hero-title"
  >
    {#if recipe.coverImageId}
      <img
        class="cover"
        src={recipeImageHref(
          recipe.id,
          recipe.coverImageId,
          imageVariants.display,
        )}
        alt={recipe.coverAltText ?? ''}
        fetchpriority="high"
      />
    {:else}
      <img class="symbol" src={logo} alt="" />
    {/if}
    <div class="details">
      <div class="eyebrow">
        <span class="featured">Featured</span>
        <span>{recipe.categoryName}</span>
      </div>
      <h1 id="hero-title">{recipe.title}</h1>
      <RatingSummary summary={recipe.ratingSummary} />
      {#if recipe.description}
        <p>{recipe.description}</p>
      {/if}
      <span class="cue">
        View recipe
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12h16m-7-7 7 7-7 7" />
        </svg>
      </span>
    </div>
  </a>
</section>

<style>
  section {
    margin-inline: calc(-1 * var(--space-page));
  }

  a {
    position: relative;
    display: block;
    inline-size: 100%;
    overflow: hidden;
    background: var(--cover-placeholder);
    text-decoration: none;
    color: var(--color-text);
    border: var(--border-width) solid var(--color-divider);
    border-inline: 0;
  }

  @media screen and (min-width: 40rem) {
    section {
      margin-inline: 0;
    }

    a {
      border-inline: var(--border-width) solid var(--color-divider);
      border-radius: var(--radius-panel);
    }
  }

  .cover {
    display: block;
    inline-size: 100%;
    aspect-ratio: var(--cover-ratio);
    object-fit: cover;
  }

  .symbol {
    --symbol-width: 22%;
    --symbol-inset: 10%;
    position: absolute;
    inset-inline-end: var(--symbol-inset);
    inset-block: 0;
    margin-block: auto;
    inline-size: var(--symbol-width);
    opacity: var(--cover-symbol-opacity);
  }

  .details {
    --content-inset: clamp(1.25rem, 5vw, 4rem);
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    gap: var(--space-medium);
    padding: var(--content-inset);
  }

  .eyebrow,
  .cue {
    display: flex;
    gap: var(--space-medium);
    align-items: center;
    font-weight: var(--weight-emphasis);
  }

  .eyebrow {
    flex-wrap: wrap;
  }

  .featured {
    --badge-size: 0.8125rem;
    --badge-tracking: 0.06em;
    --badge-padding: 0.3rem;
    padding: var(--badge-padding) var(--space-medium);
    background: var(--color-primary);
    color: var(--color-on-primary);
    border-radius: var(--radius-panel);
    font-size: var(--badge-size);
    letter-spacing: var(--badge-tracking);
    text-transform: uppercase;
  }

  h1 {
    --title-size: clamp(2rem, 4.5vw, 3.5rem);
    margin: 0;
    font-size: var(--title-size);
    text-wrap: balance;
  }

  p {
    --description-lines: 3;
    --description-size: 1.125rem;
    display: -webkit-box;
    -webkit-line-clamp: var(--description-lines);
    line-clamp: var(--description-lines);
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin: 0;
    font-size: var(--description-size);
  }

  .cue {
    margin-block-start: var(--space-small);
    padding: var(--space-small) var(--space-large);
    min-block-size: var(--tap-target);
    border-radius: var(--radius-control);
    background: var(--color-surface);
    color: var(--color-accent);
  }

  a:is(:hover, :focus-visible) .cue {
    text-decoration: underline;
  }

  svg {
    --arrow-size: 1.25rem;
    --arrow-stroke: 2;
    inline-size: var(--arrow-size);
    fill: none;
    stroke: currentColor;
    stroke-width: var(--arrow-stroke);
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (min-width: 40rem) {
    .details {
      --text-width: 54%;
      grid-template-columns: minmax(0, var(--text-width));
    }

    .cover {
      position: absolute;
      inset: 0;
      block-size: 100%;
      aspect-ratio: auto;
    }

    .cover + .details {
      --shade-start: rgb(24 9 23 / 88%);
      --shade-end: rgb(24 9 23 / 65%);
      --clear-photo: 86%;
      --color-rating: var(--color-bright-gold);
      background: linear-gradient(
        to right,
        var(--shade-start),
        var(--shade-end) var(--text-width),
        transparent var(--clear-photo)
      );
      color: var(--white);
    }
  }

  @media (width < 40rem) {
    .symbol {
      --symbol-width: 3rem;
      inset-inline-end: var(--space-medium);
      inset-block: auto var(--space-medium);
    }
  }
</style>
