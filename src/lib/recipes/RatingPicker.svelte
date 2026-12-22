<script lang="ts">
  import {
    ratingMaximum,
    ratingMinimum,
    recipeRatingOptions,
  } from './ratings.ts'
  import RatingStars from './RatingStars.svelte'

  let { saved }: { saved: number | null } = $props()
  let selected = $derived(saved)
  let preview = $state<number | null>(null)
  const displayed = $derived(preview ?? selected)

  function previewRating(event: PointerEvent, score: number) {
    if (event.pointerType === 'touch' || event.buttons !== 0) return
    preview = score === selected ? null : score
  }

  function preventWrap(event: KeyboardEvent, score: number) {
    const previous = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    if (
      (score === ratingMinimum && previous) ||
      (score === ratingMaximum && next)
    ) {
      event.preventDefault()
      preview = null
      selected = score
    }
  }
</script>

<fieldset>
  <legend>
    Your rating
    {#if selected !== null}
      <span aria-hidden="true">{selected} / {ratingMaximum}</span>
    {/if}
  </legend>
  <div class="picker">
    <RatingStars score={displayed} />
    <div class="choices">
      {#each recipeRatingOptions as score (score)}
        <input
          type="radio"
          name="rating"
          value={score}
          aria-label={`${score} out of ${ratingMaximum}`}
          onpointermove={(event) => previewRating(event, score)}
          onpointerleave={() => (preview = null)}
          onkeydown={(event) => preventWrap(event, score)}
          oninput={() => (preview = null)}
          bind:group={selected}
          required
        />
      {/each}
    </div>
  </div>
  <div class="feedback">
    {#if preview !== null}
      <span>Preview {preview} / {ratingMaximum}</span>
    {:else if selected === null}
      Choose a whole or half star.
    {:else if saved === null}
      Unsaved
    {/if}
    {#if saved !== null}
      <span>
        {selected === saved && preview === null
          ? 'Saved'
          : `Saved ${saved} / ${ratingMaximum}`}
      </span>
    {/if}
  </div>
</fieldset>

<style>
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0;
    margin-block-end: var(--space-small);
    font-weight: var(--weight-emphasis);
  }

  legend span,
  .feedback {
    color: var(--color-muted);
    font-variant-numeric: tabular-nums;
  }

  legend span {
    margin-inline-start: var(--space-medium);
  }

  .feedback {
    --feedback-size: 0.875rem;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-medium);
    margin-block-start: var(--space-small);
    font-size: var(--feedback-size);
  }

  .picker {
    --icon-size: var(--tap-target);
    position: relative;
    display: flex;
    inline-size: fit-content;
    border-radius: var(--radius-control);
  }

  .picker:has(:focus-visible) {
    outline: var(--focus-width) solid var(--color-accent);
    outline-offset: var(--focus-offset);
  }

  .choices {
    position: absolute;
    inset: 0;
    display: flex;
  }

  /* Native radios divide the row into half stars. The minimum takes the entire first star. */
  input {
    flex: 1;
    min-inline-size: 0;
    padding: 0;
    margin: 0;
    border: 0;
    opacity: 0;
    cursor: pointer;
  }

  input:first-child {
    --whole-star: 2;
    flex-grow: var(--whole-star);
  }
</style>
