import { error } from '@sveltejs/kit';

export function requireDraftAuthor(user: App.Locals['user']) {
  if (!user) error(403, 'Sign in to work on recipe drafts.');
  return user.id;
}
