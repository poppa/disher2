<script lang="ts">
  import X from '@lucide/svelte/icons/x'
  import { enhance } from '$app/forms'
  import { refreshAll } from '$app/navigation'
  import { recipeEngagementIntents } from './engagement.ts'
  import {
    ratingMaximum,
    ratingMinimum,
    recipeRatingOptions,
  } from './ratings.ts'
  import RatingStars from './RatingStars.svelte'

  let { saved }: { saved: number | null } = $props()
  let saveButton: HTMLButtonElement
  let removeButton: HTMLButtonElement
  let enhanced = $state(false)
  let error = $state('')
  // undefined means idle, null means the reader cleared their rating.
  let pending = $state<number | null>()
  const selected = $derived(pending === undefined ? saved : pending)
  let preview = $state<number | null>(null)
  const displayed = $derived(preview ?? selected)

  function enhanceRating(form: HTMLFormElement) {
    enhanced = true
    return enhance(form, ({ formData, cancel }) => {
      const score =
        formData.get('intent') === recipeEngagementIntents.removeRating
          ? null
          : Number(formData.get('rating'))
      const busy = pending !== undefined
      pending = score
      preview = null
      error = ''
      if (busy) return cancel()

      return async ({ action, result, update }) => {
        if (!form.isConnected) return
        if (
          result.type === 'redirect' &&
          new URL(result.location, action).pathname === action.pathname
        ) {
          await refreshAll()
        } else if (result.type === 'error' && !result.location) {
          error = 'Couldn’t save your rating. Please try again.'
        } else {
          await update()
        }

        // Serialize writes so rapid clicks and arrow presses keep the last choice.
        const latest = pending
        pending = undefined
        if (form.isConnected && latest !== score) {
          form.requestSubmit(latest === null ? removeButton : saveButton)
        }
      }
    }).destroy
  }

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
    }
  }
</script>

<form method="POST" {@attach enhanceRating}>
  <fieldset aria-busy={pending !== undefined}>
    <legend>
      Your rating
      <span aria-hidden="true">
        {#if displayed !== null}
          {preview !== null ? 'Preview ' : ''}{displayed} / {ratingMaximum}
        {/if}
      </span>
    </legend>
    <div class="rating-row">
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
              onchange={() => saveButton.form?.requestSubmit(saveButton)}
              checked={selected === score}
              required
            />
          {/each}
        </div>
      </div>
      <button
        bind:this={saveButton}
        hidden={enhanced}
        name="intent"
        value={recipeEngagementIntents.saveRating}
      >
        Save rating
      </button>
      <button
        bind:this={removeButton}
        class="remove"
        name="intent"
        value={recipeEngagementIntents.removeRating}
        title="Remove rating"
        aria-label="Remove rating"
        hidden={selected === null}
        formnovalidate
      >
        <X /> <span>Remove</span>
      </button>
    </div>
  </fieldset>
  {#if error}<p role="alert" class="error">{error}</p>{/if}
</form>

<style>
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0;
    margin-block-end: var(--space-small);
    font: bold var(--font-size-recipe-section) / var(--line-height-heading)
      var(--font-heading);
  }

  legend span {
    margin-inline-start: var(--space-small);
    color: var(--color-muted);
    font: var(--action-size) / var(--line-height-heading) var(--font-body);
    font-variant-numeric: tabular-nums;
  }

  .rating-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-small);
  }

  .picker {
    --icon-size: var(--tap-target);
    position: relative;
    display: flex;
    inline-size: fit-content;
    border-radius: var(--radius-control);
  }

  .picker :global(.lucide) {
    --star-inset: 0.25rem;
    padding: var(--star-inset);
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
