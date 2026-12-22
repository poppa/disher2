<script lang="ts">
  import type { RatingSummary } from '#lib/server/recipes/engagement.ts'
  import { ratingMaximum } from './ratings.ts'
  import RatingStars from './RatingStars.svelte'

  let { summary }: { summary: RatingSummary } = $props()
</script>

<div>
  <RatingStars
    score={summary.average === null ? null : Number(summary.average)}
  />
  <span>
    {#if summary.count}
      {summary.average} out of {ratingMaximum} · {summary.count}
      {summary.count === 1 ? 'rating' : 'ratings'}
    {:else}
      No ratings yet
    {/if}
  </span>
</div>

<style>
  div {
    --star-size: 1.375rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-small);
    font-size: var(--font-size-body);
  }
</style>
