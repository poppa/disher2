import { error } from '@sveltejs/kit';
import { roles } from '#lib/roles.ts';

export function requireAdmin(user: App.Locals['user'], message: string) {
  if (user?.role !== roles.admin) error(403, message);
  return user;
}
