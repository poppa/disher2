<script lang="ts">
  import { enhanceForm } from '#lib/forms.ts'
  import Heart from '@lucide/svelte/icons/heart'
  import { profilePath } from '#lib/navigation.ts'
  import { favoritesPath } from '#lib/recipes/links.ts'
  import { roleLabels } from '#lib/roles.ts'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()
  const showAccount = $derived(data.signedInEmail && !data.linkFailed && !form)
</script>

<svelte:head>
  <title>{showAccount ? 'Profile' : 'Sign in'} · Disher</title>
</svelte:head>

<section class="form-panel" aria-labelledby="account-heading">
  {#if showAccount}
    <h1 id="account-heading">Your account</h1>
    <p class="account-email">{data.signedInEmail}</p>
    {#if data.signedInRole}
      <p>Role <strong>{roleLabels[data.signedInRole]}</strong></p>
    {/if}
    <div class="account-actions">
      <a href="/recipes/drafts">Recipe drafts</a>
      <a
        class="with-icon"
        href={favoritesPath}
        data-sveltekit-preload-data="false"
      >
        <Heart />
        Favorites
      </a>
      {#if data.isAdmin}
        <a href="/admin/accounts">Manage account roles</a>
        <a href="/admin/categories">Manage categories</a>
      {/if}
      <form method="POST" {@attach enhanceForm} action="?/signOut">
        <button>Sign out</button>
      </form>
    </div>
  {:else if form?.sent}
    <h1 id="account-heading">Check your inbox</h1>
    <p>
      {data.mailpitInbox
        ? 'The local Mailpit inbox has a sign-in link for'
        : 'We sent a sign-in link to'}
      <strong>{form.email}</strong>.
    </p>
    <div class="confirmation-links">
      {#if data.mailpitInbox}
        <a href={data.mailpitInbox}>Open Mailpit inbox</a>
      {/if}
      <a href={profilePath}>
        {data.signedInEmail
          ? 'Back to profile'
          : 'Use a different email address'}
      </a>
    </div>
  {:else}
    <h1 id="account-heading">Sign in to Disher</h1>
    <p>We’ll email you a link to create an account or sign in.</p>
    {#if form?.message || data.linkFailed}
      <p class="error" role="alert">
        {form?.message ??
          'This link is no longer available. Request a new one below.'}
      </p>
    {/if}
    <form method="POST" {@attach enhanceForm} action="?/signIn">
      <label for="email">Email address</label>
      <input
        id="email"
        name="email"
        type="email"
        autocomplete="email"
        required
        value={form?.email ?? ''}
      />
      <button>Send sign-in link</button>
    </form>
  {/if}
</section>

<style>
  .account-email {
    color: var(--color-text);
  }

  .account-actions {
    display: grid;
    gap: var(--space-medium);
  }

  .confirmation-links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-medium);
  }
</style>
