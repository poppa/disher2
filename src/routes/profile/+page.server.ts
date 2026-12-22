import { MAILPIT_URL } from '$app/env/private'
import { fail, redirect } from '@sveltejs/kit'
import { homePath, profilePath } from '#lib/navigation.ts'
import { roles } from '#lib/roles.ts'
import { auth } from '#lib/server/auth.ts'
import { isAPIError } from 'better-auth/api'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = ({ locals, url }) => ({
  signedInEmail: locals.user?.email ?? null,
  signedInRole: locals.user?.role ?? null,
  isAdmin: locals.user?.role === roles.admin,
  linkFailed: url.searchParams.has('error'),
  mailpitInbox: MAILPIT_URL,
})

export const actions: Actions = {
  signIn: async ({ request }) => {
    const formEmail = (await request.formData()).get('email')
    const email = typeof formEmail === 'string' ? formEmail.trim() : ''
    if (!email) return fail(400, { message: 'Enter your email address.' })

    try {
      await auth.api.signInMagicLink({
        headers: request.headers,
        body: {
          email,
          callbackURL: profilePath,
          errorCallbackURL: profilePath,
        },
      })
    } catch (error) {
      if (isAPIError(error) && error.statusCode === 400) {
        return fail(400, { message: 'Enter a valid email address.', email })
      }
      return fail(503, {
        message: 'The link couldn’t be sent. Please try again.',
        email,
      })
    }

    return { sent: true, email }
  },
  signOut: async ({ request }) => {
    await auth.api.signOut({ headers: request.headers })
    redirect(303, homePath)
  },
}
