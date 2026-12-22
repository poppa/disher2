<script lang="ts">
  import '../app.css';
  import { homePath, profilePath } from '#lib/navigation.ts';
  import { publicRecipesPath } from '#lib/recipes/links.ts';
  import favicon from '../../graphics/logo-favicon.svg';
  import logo from '../../graphics/logo.svg';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<main>
  <header class="site-header" data-sveltekit-preload-data="false">
    <a class="brand" href={homePath}>
      <img src={logo} alt="" />
      <span>Disher</span>
    </a>
    <nav aria-label="Main navigation">
      <a href={publicRecipesPath}>Browse recipes</a>
      <a href={profilePath}>{data.signedIn ? 'Profile' : 'Sign in'}</a>
    </nav>
  </header>
  {@render children()}
</main>

<style>
  main {
    --page-width: 32rem;
    max-inline-size: var(--page-width);
    margin-inline: auto;
    padding: var(--space-page);
  }

  .site-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-small) var(--space-medium);
    margin-block-end: var(--space-large);
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-small) var(--space-medium);
  }

  nav a {
    color: var(--color-accent);
  }

  .brand {
    --logo-size: 2rem;
    --wordmark-size: 1.25rem;
    display: flex;
    align-items: center;
    inline-size: fit-content;
    gap: var(--space-small);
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
