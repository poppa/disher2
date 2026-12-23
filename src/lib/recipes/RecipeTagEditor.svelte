<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus'
  import X from '@lucide/svelte/icons/x'
  import CircleAlert from '@lucide/svelte/icons/circle-alert'
  import Info from '@lucide/svelte/icons/info'
  import { untrack } from 'svelte'
  import {
    maxRecipeTagLength,
    recipeTagKey,
    recipeTagName,
    recipeTags,
    type RecipeTag,
  } from './tags.ts'

  let { names, onedit }: { names: string[]; onedit: () => void } = $props()
  let tags = $state(untrack(() => recipeTags(names)))
  let input = $state('')
  let inputField: HTMLInputElement
  let matches = $state<{
    key: string
    suggestions: RecipeTag[]
    unavailable?: boolean
  }>()
  const name = $derived(recipeTagName(input))
  const key = $derived(recipeTagKey(input))
  const suggestions = $derived(matches?.key === key ? matches.suggestions : [])
  const hasExactMatch = $derived(
    suggestions.some((suggestion) => suggestion.key === key),
  )
  const alreadyAdded = $derived(tags.some((tag) => tag.key === key))

  $effect(() => {
    matches = undefined
    if (!key || alreadyAdded) return
    const request = new AbortController()
    const lookupKey = key
    const query = new URLSearchParams({ q: name })
    void fetch(`/recipe-tags/suggestions?${query}`, { signal: request.signal })
      .then(async (response) => {
        if (!response.ok)
          throw new Error('Tag suggestions could not be loaded.')
        const suggestions: RecipeTag[] = await response.json()
        if (!request.signal.aborted) matches = { key: lookupKey, suggestions }
      })
      .catch(() => {
        if (!request.signal.aborted)
          matches = { key: lookupKey, suggestions: [], unavailable: true }
      })
    return () => request.abort()
  })

  function remove(index: number) {
    tags.splice(index, 1)
    onedit()
    inputField.focus()
  }

  function add(tag: RecipeTag) {
    if (!tags.some(({ key }) => key === tag.key)) tags.push(tag)
    input = ''
    inputField.focus()
  }
</script>

{#if tags.length}
  <ul class="tag-actions" aria-label="Assigned tags">
    {#each tags as tag, index (tag.key)}
      <li>
        <input type="hidden" name="tag" value={tag.name} />
        <button
          type="button"
          class="with-icon tag"
          aria-label={`Remove ${tag.name}`}
          title={`Remove ${tag.name}`}
          onclick={() => remove(index)}
        >
          <span>{tag.name}</span><X />
        </button>
      </li>
    {/each}
  </ul>
{/if}

<div class="field">
  <label for="recipe-tag">Tag name</label>
  <input
    id="recipe-tag"
    bind:this={inputField}
    bind:value={input}
    maxlength={maxRecipeTagLength}
    autocomplete="off"
    onkeydown={(event) => {
      if (event.key === 'Enter' && !event.isComposing) event.preventDefault()
    }}
  />
</div>

{#if key && alreadyAdded}
  <p role="status" class="with-icon"><Info />This tag is already added.</p>
{:else if key}
  {#if !hasExactMatch}
    <button
      type="button"
      class="with-icon add-item"
      disabled={matches?.key !== key}
      onclick={() => add({ key, name })}
    >
      <Plus />Add “{name}”
    </button>
  {/if}
  {#if suggestions.length}
    <ul class="tag-actions" aria-label="Suggested tags">
      {#each suggestions as suggestion (suggestion.key)}
        <li>
          <button
            type="button"
            class="secondary"
            disabled={tags.some(({ key }) => key === suggestion.key)}
            onclick={() => add(suggestion)}
          >
            Use {suggestion.name}
          </button>
        </li>
      {/each}
    </ul>
  {:else if matches?.key === key && matches.unavailable}
    <p role="status" class="with-icon error">
      <CircleAlert />Tag suggestions are unavailable.
    </p>
  {/if}
{/if}

<style>
  /* Only dim Add if the lookup lasts long enough to notice. */
  .add-item:disabled {
    --lookup-delay: 150ms;
    transition: opacity var(--lookup-delay) step-end;
    cursor: progress;
  }

  .tag-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    min-inline-size: 0;
  }
  .tag {
    --icon-size: 1rem;
    --tag-radius: calc(var(--tap-target) / 2);
    border-radius: var(--tag-radius);
    border-color: var(--color-accent);
    background: var(--field-surface);
    color: var(--color-accent);
  }

  .tag:hover {
    color: var(--color-error);
    border-color: currentColor;
  }
  p.with-icon {
    margin: 0;
    justify-content: flex-start;
  }
</style>
