<script lang="ts">
  import logo from '../../graphics/logo.svg';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
</script>

<svelte:head>
  <title>Disher</title>
</svelte:head>

<main>
  <div class="brand">
    <img src={logo} alt="" />
    <span>Disher</span>
  </div>

  <section class="account-card" aria-labelledby="account-heading">
    {#if data.signedInEmail}
      <h1 id="account-heading">Your account</h1>
      <p class="account-email">{data.signedInEmail}</p>
      <form method="POST" action="?/signOut">
        <button>Sign out</button>
      </form>
    {:else if form?.sent}
      <h1 id="account-heading">Check your inbox</h1>
      <p>
        {data.mailpitInbox ? 'The local Mailpit inbox has a sign-in link for' : 'We sent a sign-in link to'}
        <strong>{form.email}</strong>.
      </p>
      <div class="confirmation-links">
        {#if data.mailpitInbox}
          <a href={data.mailpitInbox}>Open Mailpit inbox</a>
        {/if}
        <a href="/">Use a different email address</a>
      </div>
    {:else}
      <h1 id="account-heading">Sign in to Disher</h1>
      <p>We’ll email you a link to create an account or sign in.</p>
      {#if form?.message || data.linkFailed}
        <p class="error" role="alert">
          {form?.message ?? 'This link is no longer available. Request a new one below.'}
        </p>
      {/if}
      <form method="POST" action="?/signIn">
        <label for="email">Email address</label>
        <input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
        <button>Send sign-in link</button>
      </form>
    {/if}
  </section>
</main>

<style>
  main {
    --page-width: 32rem;
    --logo-size: 2rem;
    --wordmark-size: 1.25rem;
    max-inline-size: var(--page-width);
    margin-inline: auto;
    padding: var(--space-page);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: var(--space-small);
    margin-block-end: var(--space-large);
    font-size: var(--wordmark-size);
    font-weight: var(--weight-emphasis);
  }

  img {
    inline-size: var(--logo-size);
    block-size: var(--logo-size);
  }

  .account-card {
    --card-padding: clamp(1.25rem, 5vw, 2.5rem);
    --card-radius: 0.75rem;
    --card-border: #d7d9d0;
    padding: var(--card-padding);
    border: var(--border-width) solid var(--card-border);
    border-radius: var(--card-radius);
    background: var(--color-surface);
  }

  h1 {
    margin: 0;
    font: var(--font-size-heading) / var(--line-height-heading) var(--font-heading);
  }

  p {
    margin-block: var(--space-medium) var(--space-large);
    color: var(--color-muted);
    overflow-wrap: anywhere;
  }

  .account-email {
    color: var(--color-text);
  }

  .error {
    color: var(--color-error);
  }

  form {
    display: grid;
    gap: var(--space-small);
  }

  .confirmation-links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-medium);
  }

  label {
    font-weight: var(--weight-emphasis);
  }

  input, button {
    --pad-block: 0.7rem;
    --pad-inline: 0.85rem;
    inline-size: 100%;
    padding: var(--pad-block) var(--pad-inline);
    border: var(--border-width) solid var(--color-border);
    border-radius: var(--radius-control);
    font: inherit;
  }

  input {
    background: var(--color-surface);
    color: var(--color-text);
  }

  button {
    border-color: var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: var(--weight-emphasis);
    cursor: pointer;
  }

  button:hover {
    background: var(--color-accent-hover);
  }

  a {
    color: var(--color-accent);
  }
</style>
