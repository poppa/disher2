<script lang="ts">
  import type { RecipeImage } from '#lib/server/recipes/gallery.ts'
  import { imageVariants, recipeImageHref, selectCoverImage } from './images.ts'

  let { recipeId, images }: { recipeId: string; images: RecipeImage[] } =
    $props()
  let selectedId = $state<string | null>(null)
  const mainPhoto = $derived(
    images.find((image) => image.id === selectedId) ?? selectCoverImage(images),
  )
  let pendingId = $state<string | null>(null)
  let loadFailed = $state(false)
  const hasThumbnails = $derived(images.length > 1)

  function choosePhoto(image: RecipeImage) {
    loadFailed = false
    pendingId = image.id === mainPhoto.id ? null : image.id
  }

  function finishLoading(
    image: RecipeImage,
    event: Event & { currentTarget: Element },
  ) {
    // Reselecting a photo can leave an earlier request with the same ID in flight.
    if (pendingId !== image.id || !event.currentTarget.isConnected) return
    pendingId = null
    loadFailed = event.type === 'error'
    if (!loadFailed) selectedId = image.id
  }
</script>

<section aria-label="Recipe gallery">
  <div class={{ frame: hasThumbnails }} aria-busy={pendingId !== null}>
    <!-- Reveal the same image that finished loading so the browser only requests it once. -->
    {#each images as image (image.id)}
      {#if image.id === mainPhoto.id || image.id === pendingId}
        <img
          class="main-photo"
          hidden={image.id !== mainPhoto.id}
          onload={(event) => finishLoading(image, event)}
          onerror={(event) => finishLoading(image, event)}
          src={recipeImageHref(recipeId, image.id, imageVariants.display)}
          alt={image.altText}
        />
      {/if}
    {/each}
  </div>
  {#if hasThumbnails}
    <ul>
      {#each images as image, index (image.id)}
        <li>
          <button
            type="button"
            aria-pressed={image.id === mainPhoto.id}
            aria-label={image.altText
              ? `View ${image.altText}`
              : `View image ${index + 1}`}
            onclick={() => choosePhoto(image)}
          >
            <img
              src={recipeImageHref(recipeId, image.id, imageVariants.thumbnail)}
              alt=""
              loading="lazy"
            />
          </button>
        </li>
      {/each}
    </ul>
    {#if loadFailed}
      <p class="error" role="alert">Couldn’t load that photo. Try again.</p>
    {/if}
  {/if}
</section>

<style>
  section {
    --photo-limit: min(60vh, 30rem);
  }

  .main-photo:not([hidden]) {
    display: block;
    margin-inline: auto;
    max-inline-size: 100%;
    max-block-size: var(--photo-limit);
    border-radius: var(--radius-control);
  }

  .frame {
    --frame-ratio: 1;
    position: relative;
    inline-size: 100%;
    aspect-ratio: var(--frame-ratio);
    max-block-size: var(--photo-limit);
    background: var(--color-background);
    border-radius: var(--radius-control);
  }

  .frame .main-photo {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-small);
    padding: 0;
    margin-block: var(--space-medium) 0;
    list-style: none;
  }

  button {
    --thumbnail-size: 5rem;
    --selection-width: 2px;
    --thumbnail-inset: 2px;
    display: block;
    inline-size: var(--thumbnail-size);
    block-size: var(--thumbnail-size);
    border: var(--selection-width) solid transparent;
    padding: var(--thumbnail-inset);
    background: var(--color-surface);
  }

  button:hover {
    background: var(--color-surface);
    border-color: var(--color-border);
  }

  button[aria-pressed='true'] {
    border-color: var(--color-primary);
  }

  button img {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
    border-radius: calc(
      var(--radius-control) - var(--selection-width) - var(--thumbnail-inset)
    );
  }
</style>
