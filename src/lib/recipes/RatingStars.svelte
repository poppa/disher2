<script lang="ts">
  import Star from '@lucide/svelte/icons/star'
  import StarHalf from '@lucide/svelte/icons/star-half'
  import { ratingStars } from './ratings.ts'

  let { score }: { score: number | null } = $props()
</script>

<span class="stars" aria-hidden="true">
  {#each ratingStars(score) as fill, position (position)}
    <span class="star">
      <Star fill={fill === 'full' ? 'currentColor' : 'none'} />
      {#if fill === 'half'}
        <StarHalf fill="currentColor" />
      {/if}
    </span>
  {/each}
</span>

<style>
  .stars {
    --icon-stroke: 1.7;
    display: inline-flex;
    color: var(--color-rating);
  }

  .star {
    display: grid;
  }

  /* Keep the complete outline behind a half-filled star. */
  .star :global(.lucide) {
    grid-area: 1 / 1;
  }
</style>
