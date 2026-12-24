<script lang="ts">
  import { enhanceForm } from '#lib/forms.ts'
  import { assignableRoles, isAssignableRole, roleLabels } from '#lib/roles.ts'
  import type { PageProps } from './$types'

  let { form }: PageProps = $props()
  const account = $derived(form?.account)
</script>

<svelte:head>
  <title>Manage account roles · Disher</title>
</svelte:head>

<section class="form-panel management" aria-labelledby="account-heading">
  <h1 id="account-heading">Manage account roles</h1>
  <p>Find an existing account to assign the Editor or Admin role.</p>

  {#if form?.message}
    <p class="error" role="alert">{form.message}</p>
  {/if}

  <form method="POST" {@attach enhanceForm} action="?/findAccount">
    <label for="account-email">Account email</label>
    <input
      id="account-email"
      name="email"
      type="email"
      required
      value={form?.email ?? ''}
    />
    <button>Find account</button>
  </form>

  {#if account}
    <section class="account-result" aria-labelledby="found-account">
      <h2 id="found-account">{account.email}</h2>
      {#if form?.saved}
        <p role="status">{roleLabels[account.role]} role assigned.</p>
      {:else}
        <p>Current role <strong>{roleLabels[account.role]}</strong></p>
      {/if}

      {#if form?.canAssign}
        <form method="POST" {@attach enhanceForm} action="?/assignRole">
          <input type="hidden" name="accountId" value={account.id} />
          <label for="role">Role</label>
          <select id="role" name="role" required>
            <option
              value=""
              disabled
              selected={!isAssignableRole(account.role)}
            >
              Choose a role
            </option>
            {#each assignableRoles as role (role)}
              <option value={role} selected={account.role === role}>
                {roleLabels[role]}
              </option>
            {/each}
          </select>
          <button>Assign role</button>
        </form>
      {:else}
        <p>Choose another account to assign a role.</p>
      {/if}
    </section>
  {/if}
</section>

<style>
  .account-result {
    border-block-start: var(--border-width) solid var(--color-border);
    margin-block-start: var(--space-large);
    padding-block-start: var(--space-large);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-body);
    overflow-wrap: anywhere;
  }
</style>
