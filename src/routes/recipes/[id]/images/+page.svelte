<script lang="ts">
  import { enhanceForm, followWithoutReset } from '#lib/forms.ts'
  import ImagePlus from '@lucide/svelte/icons/image-plus'
  import Trash from '@lucide/svelte/icons/trash-2'
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
  import FormFeedback from '#lib/recipes/FormFeedback.svelte'
  import ItemActions from '#lib/recipes/ItemActions.svelte'
  import '#lib/recipes/recipe-forms.css'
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
  let removal = $state<{ id: string; trigger: HTMLButtonElement } | null>(null)

  function enhanceGallery(form: HTMLFormElement) {
    return enhanceForm(form, (destination, data) => {
      removal = null
      if (data.get('intent') === galleryActions.upload) {
        form.reset()
        return followWithoutReset(destination)
      }
    })
  }

  function focusCancel(button: HTMLButtonElement) {
    button.focus()
  }

  function cancelRemoval() {
    removal?.trigger.focus()
    removal = null
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (event.key === 'Escape' && removal) {
      event.preventDefault()
      cancelRemoval()
    }
  }}
/>

<svelte:head>
  <title>Manage images · Disher</title>
</svelte:head>

<section
  class="form-panel management recipe-workspace"
  aria-labelledby="gallery-heading"
>
  <a href={recipeEditorHref(data.recipeId, data.state)}>
    Back to recipe editor
  </a>
  <h1 id="gallery-heading">Manage images</h1>
  <p>{data.title || 'Untitled draft'}</p>
  {#if form?.message}
    <FormFeedback error message={form.message} />
  {:else if data.notice && !data.noticeImageId}
    <FormFeedback message={data.notice} />
  {/if}
  {#if data.images.length < maxRecipeImages}
    <form
      class="recipe-part upload"
      method="POST"
      {@attach enhanceGallery}
      enctype="multipart/form-data"
    >
      <div class="field">
        <label for="upload-image">Upload image</label>
        <input
          id="upload-image"
          type="file"
          name="image"
          accept={recipeImageAccept}
          required
        />
      </div>
      <div class="field">
        <label for="upload-alt-text">Alt text (optional)</label>
        <input id="upload-alt-text" name="altText" />
      </div>
      <button class="with-icon" name="intent" value={galleryActions.upload}>
        <ImagePlus />Add image
      </button>
    </form>
  {/if}

  {#each data.images as image, index (image.id)}
    <section
      class="gallery-entry"
      tabindex="-1"
      id={`image-${image.id}`}
      aria-label={`Image ${index + 1}`}
    >
      <img
        src={recipeImageHref(data.recipeId, image.id, imageVariants.thumbnail)}
        alt={image.altText}
      />
      <div class="image-details">
        {#if image.id === cover?.id}
          <div class="cover">
            <strong>Cover image</strong>
            {#if !image.isCover}<span>First image used automatically</span>{/if}
          </div>
        {/if}
        {#if !form && data.notice && data.noticeImageId === image.id}
          <FormFeedback message={data.notice} />
        {/if}
        <form class="image-form" method="POST" {@attach enhanceGallery}>
          <input type="hidden" name="imageId" value={image.id} />
          <input type="hidden" name="position" value={image.position} />
          <div class="field">
            <label for={`alt-${image.id}`}>Alt text</label>
            <input
              id={`alt-${image.id}`}
              name="altText"
              value={image.altText}
            />
          </div>
          <div class="action-row">
            <button
              class="secondary"
              name="intent"
              value={galleryActions.describe}
            >
              Save alt text
            </button>
            {#if !image.isCover}
              <button
                class="secondary"
                name="intent"
                value={galleryActions.cover}
              >
                Set as cover
              </button>
            {/if}
            <ItemActions item="image" {index} count={data.images.length} />
            <button
              class="danger with-icon"
              type="button"
              aria-expanded={removal?.id === image.id}
              onclick={({ currentTarget }) => {
                removal = { id: image.id, trigger: currentTarget }
              }}
            >
              <Trash />Remove image
            </button>
          </div>
        </form>
        {#if removal?.id === image.id}
          <form
            method="POST"
            {@attach enhanceGallery}
            class="confirmation"
            aria-label="Confirm image removal"
          >
            <input type="hidden" name="imageId" value={image.id} />
            <p class="error">
              <TriangleAlert />Removing this image is permanent.
            </p>
            <div class="action-row">
              <button
                class="danger"
                name="intent"
                value={galleryActions.remove}
              >
                Confirm removal
              </button>
              <button
                type="button"
                class="secondary"
                {@attach focusCancel}
                onclick={cancelRemoval}
              >
                Cancel
              </button>
            </div>
          </form>
        {/if}
      </div>
    </section>
  {/each}
</section>

<style>
  h1 {
    margin-block: var(--space-medium);
  }

  .upload {
    margin-block-start: var(--space-medium);
    align-items: end;
  }

  .gallery-entry {
    --preview-width: 12rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-large);
    border-block-start: var(--border-width) solid var(--section-line);
    margin-block-start: var(--space-large);
    padding-block-start: var(--space-large);
    scroll-margin-block-start: var(--space-medium);
  }

  img {
    display: block;
    inline-size: min(100%, var(--preview-width));
    aspect-ratio: var(--cover-ratio);
    object-fit: contain;
    border-radius: var(--radius-control);
    background: var(--color-background);
  }

  .image-details,
  form.image-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--space-medium);
  }

  .cover {
    --caption-size: 0.9375rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-small);
    color: var(--color-muted);
    font-size: var(--caption-size);
  }

  .cover strong {
    --badge-padding: 0.25rem;
    border-radius: var(--radius-control);
    padding: var(--badge-padding) var(--space-small);
    color: var(--color-accent);
    background: var(--color-accent-surface);
  }

  .confirmation {
    padding: var(--space-medium);
    border: var(--border-width) solid var(--color-error);
    border-radius: var(--radius-control);
  }

  .confirmation p {
    display: flex;
    align-items: center;
    gap: var(--space-small);
    margin: 0;
    font-weight: var(--weight-emphasis);
  }

  @media (min-width: 40rem) {
    .gallery-entry {
      grid-template-columns: var(--preview-width) minmax(0, 1fr);
    }
  }

  @media (min-width: 64rem) {
    form.upload {
      grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
    }
  }
</style>
