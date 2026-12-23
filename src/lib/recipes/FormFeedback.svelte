<script lang="ts">
  import CircleAlert from '@lucide/svelte/icons/circle-alert'
  import CircleCheck from '@lucide/svelte/icons/circle-check'

  let { message, error = false }: { message: string; error?: boolean } =
    $props()

  function revealError(node: HTMLElement) {
    if (!error) return
    const frame = requestAnimationFrame(() => {
      node.focus({ preventScroll: true })
      node.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }
</script>

<p
  class={['feedback', { error }]}
  role={error ? 'alert' : 'status'}
  tabindex="-1"
  {@attach revealError}
>
  {#if error}<CircleAlert />{:else}<CircleCheck />{/if}
  {message}
</p>

<style>
  p.feedback {
    display: flex;
    align-items: center;
    gap: var(--space-small);
    margin: 0;
    color: var(--color-accent);
    font-weight: var(--weight-emphasis);
  }

  p.error {
    --error-tint: 6%;
    color: var(--color-error);
    border-inline-start: var(--focus-width) solid currentColor;
    background: color-mix(
      in srgb,
      var(--color-error) var(--error-tint),
      var(--color-surface)
    );
    padding: var(--space-small) var(--space-medium);
  }
</style>
