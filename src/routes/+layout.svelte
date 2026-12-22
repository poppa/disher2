<script lang="ts">
  import '../app.css';
  import { onMount, untrack } from 'svelte';
  import { homePath, profilePath } from '#lib/navigation.ts';
  import { publicRecipesPath } from '#lib/recipes/links.ts';
  import { themeCookie, themeLifetimeSeconds } from '#lib/theme.ts';
  import logo from '../../graphics/logo-favicon.svg';
  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();
  // A preloaded page may carry an older preference than the live selector.
  let theme = $state(untrack(() => data.theme));
  let interactive = $state(false);
  onMount(() => { interactive = true; });

  $effect(() => {
    // Renew manual choices on each visit. System needs no stored override.
    const lifetime = theme === 'system' ? 0 : themeLifetimeSeconds;
    document.cookie = `${themeCookie}=${theme}; Path=/; Max-Age=${lifetime}; SameSite=Lax`;
  });
</script>

<svelte:head>
  <meta name="color-scheme" content={theme === 'system' ? 'light dark' : theme} />
  <link rel="icon" href={logo} />
</svelte:head>

<div class="page">
  <header data-sveltekit-preload-data="false">
    <a class="brand" href={homePath}>
      <img src={logo} alt="" />
      Disher
    </a>
    <nav aria-label="Main navigation">
      <a href={publicRecipesPath}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
        </svg>
        Browse recipes
      </a>
      <a href={profilePath}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 7 0 0 1 16 0" />
        </svg>
        {data.signedIn ? 'Profile' : 'Sign in'}
      </a>
    </nav>
    <div class="theme">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {#if theme === 'system'}
          <rect x="2" y="4" width="20" height="14" rx="2" />
          <path d="M12 18v3m-4 0h8" />
        {:else if theme === 'light'}
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
        {:else}
          <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />
        {/if}
      </svg>
      <select aria-label="Theme" disabled={!interactive} bind:value={theme}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  </header>
  <main>{@render children()}</main>
</div>

<style>
  .page {
    --page-width: 75rem;
    max-inline-size: var(--page-width);
    margin-inline: auto;
    padding-inline: var(--space-page);
    padding-block-end: var(--space-section);
  }

  header {
    --nav-gap: clamp(1rem, 3vw, 2rem);
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--space-small) var(--nav-gap);
    padding-block: var(--space-medium) var(--space-small);
    border-block-end: var(--border-width) solid var(--color-divider);
    margin-block-end: var(--space-section);
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    grid-row: 2;
    grid-column: 1 / -1;
    gap: var(--space-small) var(--nav-gap);
  }

  @media (min-width: 40rem) {
    header {
      grid-template-columns: 1fr auto auto;
      padding-block: var(--space-large);
    }

    nav {
      grid-area: auto;
    }
  }

  a {
    gap: var(--space-small);
    font-weight: var(--weight-emphasis);
    text-decoration: none;
  }

  nav a:hover {
    text-decoration: underline;
  }

  .brand {
    --logo-size: 2.5rem;
    --wordmark-size: 1.65rem;
    --wordmark-spacing: -0.035em;
    color: var(--color-text);
    font-size: var(--wordmark-size);
    font-weight: bold;
    letter-spacing: var(--wordmark-spacing);
  }

  img {
    inline-size: var(--logo-size);
    block-size: var(--logo-size);
  }

  svg {
    --icon-size: 1.25rem;
    --icon-stroke: 1.8;
    inline-size: var(--icon-size);
    block-size: var(--icon-size);
    stroke: currentColor;
    stroke-width: var(--icon-stroke);
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
  }

  .theme {
    position: relative;
    display: flex;
    align-items: center;
  }

  .theme svg {
    position: absolute;
    pointer-events: none;
  }

  .theme svg:first-child {
    inset-inline-start: var(--space-medium);
  }

  .chevron {
    inset-inline-end: var(--space-small);
  }

  select {
    --pad-icon: 2.5rem;
    --pad-arrow: 2rem;
    --pill-radius: 2rem;
    appearance: none;
    inline-size: auto;
    padding-inline: var(--pad-icon) var(--pad-arrow);
    border-radius: var(--pill-radius);
    cursor: pointer;
  }
</style>
