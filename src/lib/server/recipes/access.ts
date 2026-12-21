import { error } from '@sveltejs/kit';

export function requireSignedInUserId(user: App.Locals['user']) {
  if (!user) error(403, 'Sign in to work on recipe drafts.');
  return user.id;
}
