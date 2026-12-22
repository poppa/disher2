<script lang="ts">
  import { ratingStars } from './ratings.ts'

  let { score }: { score: number | null } = $props()
  const star =
    'M12 2 15 8.5 22 9.5 17 14.5 18.2 21.5 12 18.1 5.8 21.5 7 14.5 2 9.5 9 8.5Z'
</script>

<span aria-hidden="true">
  {#each ratingStars(score) as fill, position (position)}
    <svg viewBox="0 0 24 24">
      <path
        d={star}
        fill="none"
        stroke="currentColor"
        stroke-linejoin="round"
      />
      {#if fill !== 'outline'}
        <path d={star} fill="currentColor" class={{ half: fill === 'half' }} />
      {/if}
    </svg>
  {/each}
</span>

<style>
  span {
    display: inline-flex;
    color: var(--color-rating);
  }

  svg {
    --star-stroke: 1.7;
    inline-size: var(--star-size);
    block-size: var(--star-size);
    stroke-width: var(--star-stroke);
  }

  .half {
    clip-path: inset(0 50% 0 0);
  }
</style>
