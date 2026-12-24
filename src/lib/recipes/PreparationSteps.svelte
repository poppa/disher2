<script lang="ts">
  import Check from '@lucide/svelte/icons/check'

  let { steps }: { steps: string[] } = $props()
</script>

<ol>
  {#each steps as step, position (`${position}:${step}`)}
    <li>
      <label>
        <input
          type="checkbox"
          autocomplete="off"
          aria-label={`Step ${position + 1}`}
          aria-describedby={`step-${position + 1}`}
        />
        <span class="marker" aria-hidden="true"><Check /></span>
        <span class="instruction" id={`step-${position + 1}`}>{step}</span>
      </label>
    </li>
  {/each}
</ol>

<style>
  ol {
    --marker-size: 2.125rem;
    --marker-radius: 50%;
    --line-width: 2px;
    --line-tint: 28%;
    --line-color: color-mix(
      in srgb,
      var(--color-primary) var(--line-tint),
      var(--color-surface)
    );
    padding: 0;
    margin-block: var(--space-small) 0;
  }

  li::marker {
    content: '';
  }

  li:not(:last-child) {
    position: relative;
    padding-block-end: var(--space-large);
  }

  li:not(:last-child)::before {
    content: '';
    position: absolute;
    inset-inline-start: calc((var(--marker-size) - var(--line-width)) / 2);
    inset-block: var(--marker-size) 0;
    inline-size: var(--line-width);
    background: var(--line-color);
  }

  label {
    position: relative;
    display: grid;
    grid-template-columns: var(--marker-size) minmax(0, 1fr);
    gap: var(--space-medium);
    cursor: pointer;
  }

  /* Center the full tap target over the smaller visible circle. */
  input {
    --target-offset: calc((var(--marker-size) - var(--tap-target)) / 2);
    position: absolute;
    inset-block-start: var(--target-offset);
    inset-inline-start: var(--target-offset);
    inline-size: var(--tap-target);
    block-size: var(--tap-target);
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  .marker {
    display: grid;
    place-items: center;
    block-size: var(--marker-size);
    border-radius: var(--marker-radius);
    background: var(--color-primary);
    color: var(--color-on-primary);
    font-size: var(--font-size-body);
  }

  input:not(:checked) + .marker::before {
    content: counter(list-item);
  }

  input:not(:checked) + .marker :global(svg) {
    display: none;
  }

  input:focus-visible + .marker {
    outline: var(--focus-width) solid var(--color-accent);
    outline-offset: var(--focus-offset);
  }

  input:checked + .marker {
    background: var(--color-accent-surface);
    color: var(--color-accent);
    border: var(--border-width) solid currentColor;
  }

  .instruction {
    padding-block-start: calc((var(--marker-size) - 1lh) / 2);
    font-weight: normal;
    white-space: pre-wrap;
  }

  input:checked ~ .instruction {
    color: var(--color-muted);
  }

  @media (hover: hover) {
    label:hover .marker {
      box-shadow: 0 0 0 var(--focus-offset) var(--line-color);
    }
  }
</style>
