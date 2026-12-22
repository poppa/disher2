<script lang="ts">
  import '../app.css'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import Monitor from '@lucide/svelte/icons/monitor'
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import UserRound from '@lucide/svelte/icons/user-round'
  import { onMount, untrack } from 'svelte'
  import { homePath, profilePath } from '#lib/navigation.ts'
  import { publicRecipesPath } from '#lib/recipes/links.ts'
  import { themeCookie, themeLifetimeSeconds, themes } from '#lib/theme.ts'
  import logo from '../../graphics/logo-favicon.svg'
  import type { LayoutProps } from './$types'

  let { data, children }: LayoutProps = $props()
  const browseLabel = 'Browse recipes'
  const accountLabel = $derived(data.signedIn ? 'Profile' : 'Sign in')

  // A preloaded page may carry an older preference than the live button.
  let theme = $state(untrack(() => data.theme))
  const current = $derived(themes[theme])
  const themeLabel = $derived(
    `${current.name} theme. Switch to ${themes[current.next].name}`,
  )
  let interactive = $state(false)
  onMount(() => {
    interactive = true
  })

  $effect(() => {
    // Renew manual choices on each visit. System needs no stored override.
    const lifetime = theme === 'system' ? 0 : themeLifetimeSeconds
    document.cookie = `${themeCookie}=${theme}; Path=/; Max-Age=${lifetime}; SameSite=Lax`
  })
</script>

<svelte:head>
  <meta
    name="color-scheme"
    content={theme === 'system' ? 'light dark' : theme}
  />
  <link rel="icon" href={logo} />
</svelte:head>

<div class="page">
  <header data-sveltekit-preload-data="false">
    <a class="brand" href={homePath}>
      <img src={logo} alt="" />
      Disher
    </a>
    <nav aria-label="Main navigation">
      <a href={publicRecipesPath} aria-label={browseLabel} title={browseLabel}>
        <BookOpen />
        <span>{browseLabel}</span>
      </a>
      <a href={profilePath} aria-label={accountLabel} title={accountLabel}>
        <UserRound />
        <span>{accountLabel}</span>
      </a>
    </nav>
    <button
      class="theme"
      type="button"
      title={themeLabel}
      aria-label={themeLabel}
      disabled={!interactive}
      onclick={() => (theme = current.next)}
    >
      {#if theme === 'system'}
        <Monitor />
      {:else if theme === 'light'}
        <Sun />
      {:else}
        <Moon />
      {/if}
    </button>
  </header>
  <main>{@render children()}</main>
</div>

<style>
  .page {
    --page-width: 75rem;
    max-inline-size: var(--page-width);
    margin-inline: auto;
    padding-inline: var(--space-page);
    padding-block-end: var(--space-page);
  }

  header {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: var(--space-small);
    padding-block: var(--space-medium);
  }

  nav {
    display: flex;
    gap: var(--space-small);
  }

  a {
    gap: var(--space-small);
    font-weight: var(--weight-emphasis);
    text-decoration: none;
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

  nav a,
  .theme {
    --tap-target: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--tap-target);
    block-size: var(--tap-target);
    padding: 0;
    border: var(--border-width) solid var(--color-border);
    border-radius: calc(var(--tap-target) / 2);
    background: var(--color-surface);
    color: var(--color-text);
  }

  nav a:hover,
  .theme:hover {
    background: var(--color-background);
    color: var(--color-accent);
    border-color: currentColor;
  }

  nav span {
    display: none;
  }

  @media (min-width: 40rem) {
    nav a {
      inline-size: auto;
      padding-inline: var(--space-medium);
      white-space: nowrap;
    }

    nav span {
      display: inline;
    }
  }
</style>
