<script lang="ts">
  import DraftEditor from '#lib/recipes/DraftEditor.svelte';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<svelte:head>
  <title>{data.id ? 'Edit draft' : 'New draft'} · Disher</title>
</svelte:head>

<section class="form-panel" aria-labelledby="draft-heading">
  <a href="/recipes/drafts">Back to drafts</a>
  <h1 id="draft-heading">{data.id ? 'Edit draft' : 'New draft'}</h1>

  {#if form?.message}
    <p class="error" role="alert">{form.message}</p>
    {#if form.stale && data.id}
      <a href={`/recipes/drafts/${data.id}`} data-sveltekit-reload>Load latest draft</a>
    {/if}
  {:else if data.saved}
    <p role="status">Draft saved.</p>
  {/if}

  {#key data.id}
    <DraftEditor
      values={form?.values ?? data.values}
      revision={form ? form.revision : data.revision}
      stale={form?.stale ?? false}
      categories={data.categories}
    />
  {/key}
</section>

<style>
  .form-panel h1 {
    margin-block: var(--space-medium);
  }
</style>
