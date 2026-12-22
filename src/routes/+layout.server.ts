import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
  // Recheck the session on navigation because an email link can sign in another tab.
  void url.pathname;
  return { signedIn: Boolean(locals.user) };
};
