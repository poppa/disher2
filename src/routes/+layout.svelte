<script lang="ts">
  import '../app.css';
  import favicon from '../../graphics/logo-favicon.svg';
  import logo from '../../graphics/logo.svg';

  let { children } = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<main>
  <a class="brand" href="/">
    <img src={logo} alt="" />
    <span>Disher</span>
  </a>
  {@render children()}
</main>

<style>
  main {
    --page-width: 32rem;
    max-inline-size: var(--page-width);
    margin-inline: auto;
    padding: var(--space-page);
  }

  .brand {
    --logo-size: 2rem;
    --wordmark-size: 1.25rem;
    display: flex;
    align-items: center;
    inline-size: fit-content;
    gap: var(--space-small);
    margin-block-end: var(--space-large);
    color: var(--color-text);
    font-size: var(--wordmark-size);
    font-weight: var(--weight-emphasis);
    text-decoration: none;
  }

  img {
    inline-size: var(--logo-size);
    block-size: var(--logo-size);
  }
</style>
