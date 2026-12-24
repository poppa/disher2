<script lang="ts">
  import { enhanceForm } from '#lib/forms.ts'
  import CategoryTree from '#lib/categories/CategoryTree.svelte'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
  const selected = $derived(data.selected)
  const name = $derived(form?.details?.name ?? selected?.name ?? '')
  const parentId = $derived(
    (form?.details ? form.details.parentId : selected?.parentId) ?? '',
  )
</script>

<svelte:head>
  <title>Manage categories · Disher</title>
</svelte:head>

{#snippet categorySnapshot(category: NonNullable<typeof selected>)}
  <input type="hidden" name="id" value={category.id} />
  <input type="hidden" name="expectedName" value={category.name} />
  <input
    type="hidden"
    name="expectedParentId"
    value={category.parentId ?? ''}
  />
{/snippet}

<section class="form-panel management" aria-labelledby="category-heading">
  <h1 id="category-heading">Manage categories</h1>

  {#if data.notice && !form?.message}
    <p role="status">{data.notice}</p>
  {/if}

  {#if data.tree.length}
    <nav aria-label="Category tree">
      <CategoryTree
        nodes={data.tree}
        selectedId={selected?.id}
        hrefFor={(id) => `?category=${id}`}
      />
    </nav>
  {:else}
    <p>Add the first category to start the tree.</p>
  {/if}

  <section class="category-editor" aria-labelledby="category-editor-heading">
    <header>
      <h2 id="category-editor-heading">
        {selected ? 'Edit category' : 'New category'}
      </h2>
      {#if selected}
        <a href="/admin/categories">New category</a>
      {/if}
    </header>

    {#if form?.message}
      <p class="error" role="alert">{form.message}</p>
    {/if}

    <form
      method="POST"
      {@attach enhanceForm}
      action={selected ? `?/update&category=${selected.id}` : '?/create'}
    >
      {#if selected}
        {@render categorySnapshot(selected)}
      {/if}
      <label for="category-name">Category name</label>
      <input id="category-name" name="name" required value={name} />
      <label for="category-parent">Parent category</label>
      <select id="category-parent" name="parentId">
        <option value="" selected={parentId === ''}>Top level</option>
        {#each data.parents as parent (parent.id)}
          <option value={parent.id} selected={parentId === parent.id}>
            {parent.label}
          </option>
        {/each}
      </select>
      <button>{selected ? 'Save category' : 'Add category'}</button>
    </form>

    {#if selected}
      <form
        class="delete-category"
        method="POST"
        {@attach enhanceForm}
        action={`?/delete&category=${selected.id}`}
      >
        {@render categorySnapshot(selected)}
        <button>Delete category</button>
      </form>
    {/if}
  </section>
</section>

<style>
  nav {
    margin-block: var(--space-medium) var(--space-large);
  }

  .category-editor {
    border-block-start: var(--border-width) solid var(--color-border);
    padding-block-start: var(--space-large);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-small);
    margin-block-end: var(--space-medium);
  }

  h2 {
    --category-heading-size: 1.25rem;
    margin: 0;
    font-size: var(--category-heading-size);
  }

  .delete-category {
    margin-block-start: var(--space-medium);
  }

  .delete-category button {
    border-color: var(--color-error);
    background: var(--color-surface);
    color: var(--color-error);
  }

  .delete-category button:hover {
    background: var(--color-background);
  }
</style>
