import { enhance } from '$app/forms'
import { goto } from '$app/navigation'

export function followWithoutReset(destination: URL) {
  // eslint-disable-next-line svelte/no-navigation-without-resolve -- The server redirect is already resolved against the form action.
  return goto(destination, { refreshAll: true, reset: false })
}

// Adapt SvelteKit's form action to a Svelte attachment. Keep one submission
// per form in flight, including while its redirect is loading.
// Return a navigation promise from onRedirect to override the default redirect.
export function enhanceForm(
  form: HTMLFormElement,
  onRedirect?: (destination: URL, data: FormData) => Promise<void> | void,
) {
  return enhance(form, ({ cancel }) => {
    if (form.ariaBusy === 'true') return cancel()
    form.ariaBusy = 'true'
    return async ({ result, formData, action, update }) => {
      try {
        if (!form.isConnected) return
        if (result.type === 'redirect' && onRedirect) {
          const navigation = onRedirect(
            new URL(result.location, action),
            formData,
          )
          if (navigation) return await navigation
        }
        // Keep submitted values, but refresh choices that may have gone stale
        // (for example, a deleted category can cause a validation failure).
        await update({
          reset: false,
          refreshAll: result.type === 'success' || result.type === 'failure',
        })
      } finally {
        form.ariaBusy = null
      }
    }
  }).destroy
}
