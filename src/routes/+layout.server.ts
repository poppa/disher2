import { themeCookie, themePreference } from '#lib/theme.ts'
import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = ({ locals, url, cookies }) => {
  // Recheck the session on navigation because an email link can sign in another tab.
  void url.pathname
  return {
    signedIn: Boolean(locals.user),
    theme: themePreference(cookies.get(themeCookie)),
  }
}
