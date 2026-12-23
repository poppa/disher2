<script lang="ts">
  import ArrowUp from '@lucide/svelte/icons/arrow-up'
  import ArrowDown from '@lucide/svelte/icons/arrow-down'
  import Trash from '@lucide/svelte/icons/trash-2'
  import { galleryActions } from './images.ts'

  type Actions =
    | {
        item: 'ingredient' | 'group' | 'step'
        move: (direction: -1 | 1) => void
        remove: () => void
      }
    | { item: 'image'; move?: never; remove?: never }

  let {
    item,
    index,
    count,
    move,
    remove,
  }: Actions & { index: number; count: number } = $props()
</script>

<div class="item-actions">
  {#if count > 1}
    <button
      type={move ? 'button' : 'submit'}
      name="intent"
      value={galleryActions.moveUp}
      class="icon-action"
      disabled={index === 0}
      title={`Move ${item} up`}
      aria-label={`Move ${item} up`}
      onclick={() => move?.(-1)}
    >
      <ArrowUp />
    </button>
    <button
      type={move ? 'button' : 'submit'}
      name="intent"
      value={galleryActions.moveDown}
      class="icon-action"
      disabled={index === count - 1}
      title={`Move ${item} down`}
      aria-label={`Move ${item} down`}
      onclick={() => move?.(1)}
    >
      <ArrowDown />
    </button>
  {/if}
  {#if remove}
    <button
      type="button"
      class="icon-action remove"
      title={`Remove ${item}`}
      aria-label={`Remove ${item}`}
      onclick={remove}
    >
      <Trash />
    </button>
  {/if}
</div>

<style>
  .item-actions {
    display: flex;
    align-items: center;
  }

  .icon-action {
    --icon-size: 1.125rem;
    display: grid;
    place-items: center;
    inline-size: var(--tap-target);
    block-size: var(--tap-target);
    padding: 0;
    background: transparent;
    border-color: transparent;
    color: var(--color-text);
  }

  .icon-action.remove {
    color: var(--color-error);
  }

  .icon-action:disabled {
    --disabled-opacity: 0.35;
  }

  .icon-action:enabled:hover {
    border-color: currentColor;
    background: var(--field-surface);
  }
</style>
