<script lang="ts">
  import './recipe-forms.css'
  import { afterNavigate, beforeNavigate } from '$app/navigation'
  import { recipeStates, type RecipeForm, type RecipeIssue } from './draft.ts'
  import { recipeGalleryHref } from './images.ts'
  import { publicRecipeHref, recipeEditorHref } from './links.ts'
  import FormFeedback from './FormFeedback.svelte'
  import RecipeEditor from './RecipeEditor.svelte'
  import type { loadRecipeEditor } from '#lib/server/recipes/editor.ts'

  let {
    data,
    form,
    notice,
  }: {
    data: Awaited<ReturnType<typeof loadRecipeEditor>>
    form?:
      | (RecipeIssue & {
          values: RecipeForm
          revision: number | null
          stale: boolean
        })
      | null
    notice?: string
  } = $props()

  const isDraft = $derived(data.state === recipeStates.draft)
  const heading = $derived(
    isDraft ? (data.id ? 'Edit draft' : 'New draft') : 'Edit recipe',
  )

  // Visiting the gallery leaves the editor. Keep pending edits in this tab only.
  const galleryPath = $derived(data.id && recipeGalleryHref(data.id))
  const galleryEditsKey = 'disher:gallery-edits'
  const revision = $derived(form ? form.revision : data.revision)
  const editorKey = $derived(
    `${data.editorId}:${data.id}:${data.state}:${revision}`,
  )
  let editor = $state<ReturnType<typeof RecipeEditor>>()
  let values = $derived(form?.values ?? data.values)

  beforeNavigate(({ to }) => {
    if (
      !editor ||
      !galleryPath ||
      to?.url.pathname !== galleryPath ||
      form?.stale
    )
      return
    const pending = { editorKey, values: editor.readValues() }
    try {
      sessionStorage.setItem(galleryEditsKey, JSON.stringify(pending))
    } catch {
      // The gallery remains available when the browser blocks storage.
    }
  })

  afterNavigate(({ from }) => {
    if (!galleryPath || from?.url.pathname !== galleryPath) return
    try {
      const saved = sessionStorage.getItem(galleryEditsKey)
      if (!saved) return
      sessionStorage.removeItem(galleryEditsKey)
      const pending = JSON.parse(saved)
      if (pending.editorKey === editorKey) values = pending.values
    } catch {
      // Keep the server values if the tab's copy is unavailable.
    }
  })
</script>

<svelte:head>
  <title>{heading} · Disher</title>
</svelte:head>

<section
  class="form-panel management recipe-workspace"
  aria-labelledby="editor-heading"
>
  <nav aria-label="Recipe navigation">
    {#if data.canManageRecipe}
      <a href="/recipes/drafts">
        {isDraft ? 'Back to drafts' : 'Back to recipes'}
      </a>
    {/if}
    {#if !isDraft && data.id}
      <a
        href={publicRecipeHref(data.slug ?? data.id)}
        data-sveltekit-preload-data="false"
      >
        View published recipe
      </a>
    {/if}
    {#if galleryPath}
      <a href={galleryPath}>Manage images</a>
    {/if}
  </nav>
  <h1 id="editor-heading">{heading}</h1>

  {#if form?.message && !form.section}
    <FormFeedback error message={form.message} />
    {#if form.stale && data.id}
      <a href={recipeEditorHref(data.id, data.state)} data-sveltekit-reload>
        {isDraft ? 'Load latest draft' : 'Load latest recipe'}
      </a>
    {/if}
  {/if}

  {#key values}
    <RecipeEditor
      bind:this={editor}
      {values}
      issue={form}
      notice={form ? undefined : notice}
      {revision}
      stale={form?.stale ?? false}
      categories={data.categories}
      recipeState={data.state}
      canManageRecipe={data.canManageRecipe}
      slug={data.slug}
    />
  {/key}
</section>

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-small) var(--space-medium);
  }

  .form-panel h1 {
    margin-block: var(--space-medium);
  }
</style>
