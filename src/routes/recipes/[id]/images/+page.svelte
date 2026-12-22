<script lang="ts">
  import {
    galleryActions,
    imageVariants,
    maxRecipeImages,
    recipeImageAccept,
    recipeImageHref,
    selectCoverImage,
  } from '#lib/recipes/images.ts'
  import { recipeEditorHref } from '#lib/recipes/links.ts'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
  const cover = $derived(selectCoverImage(data.images))
</script>

<svelte:head>
  <title>Manage images · Disher</title>
</svelte:head>

<section class="form-panel management" aria-labelledby="gallery-heading">
  <a href={recipeEditorHref(data.recipeId, data.state)}>
    Back to recipe editor
  </a>
  <h1 id="gallery-heading">Manage images</h1>
  <p>{data.title || 'Untitled draft'}</p>
  {#if form?.message}<p class="error" role="alert">{form.message}</p>
  {:else if data.notice}<p role="status">{data.notice}</p>{/if}

  {#if data.images.length < maxRecipeImages}
    <form method="POST" enctype="multipart/form-data">
      <label for="upload-image">Upload image</label>
      <input
        id="upload-image"
        type="file"
        name="image"
        accept={recipeImageAccept}
        required
      />
      <label for="upload-alt-text">Alt text (optional)</label>
      <input id="upload-alt-text" name="altText" />
      <button name="intent" value={galleryActions.upload}>Add image</button>
    </form>
  {/if}

  {#each data.images as image, index (image.id)}
    <section class="gallery-entry" aria-label={`Image ${index + 1}`}>
      <img
        src={recipeImageHref(data.recipeId, image.id, imageVariants.thumbnail)}
        alt={image.altText}
      />
      {#if image.id === cover?.id}<p>Cover image</p>{/if}
      <form method="POST">
        <input type="hidden" name="imageId" value={image.id} />
        <input type="hidden" name="position" value={image.position} />
        <label for={`alt-${image.id}`}>Alt text</label>
        <input id={`alt-${image.id}`} name="altText" value={image.altText} />
        <button name="intent" value={galleryActions.describe}>
          Save alt text
        </button>
        <div class="action-row">
          {#if !image.isCover}
            <button name="intent" value={galleryActions.cover}>
              Set as cover
            </button>
          {/if}
          <button
            name="intent"
            value={galleryActions.moveUp}
            disabled={index === 0}
          >
            Move image up
          </button>
          <button
            name="intent"
            value={galleryActions.moveDown}
            disabled={index === data.images.length - 1}
          >
            Move image down
          </button>
          <button name="intent" value={galleryActions.remove}>
            Remove image
          </button>
        </div>
      </form>
    </section>
  {/each}
</section>

<style>
  h1 {
    margin-block: var(--space-medium);
  }

  .gallery-entry {
    border-block-start: var(--border-width) solid var(--color-border);
    margin-block-start: var(--space-large);
    padding-block-start: var(--space-medium);
  }

  img {
    --gallery-preview-width: 12rem;
    display: block;
    max-inline-size: min(100%, var(--gallery-preview-width));
    block-size: auto;
  }
</style>
