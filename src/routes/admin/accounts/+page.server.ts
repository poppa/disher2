import { error, fail } from '@sveltejs/kit';
import { isAssignableRole, roles } from '#lib/roles.ts';
import { assignAccountRole, findAccountByEmail } from '#lib/server/admin/accounts.ts';
import { db } from '#lib/server/db/index.ts';
import type { Actions, PageServerLoad } from './$types';

function requireAdmin(user: App.Locals['user']) {
  if (user?.role !== roles.admin) error(403, 'Only Admins can manage account roles.');
  return user;
}

export const load: PageServerLoad = ({ locals }) => {
  requireAdmin(locals.user);
};

export const actions: Actions = {
  findAccount: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user);
    const entry = (await request.formData()).get('email');
    const email = typeof entry === 'string' ? entry.trim() : '';
    if (!email) return fail(400, { message: 'Enter the account’s email address.' });

    const account = await findAccountByEmail(db, email);
    if (!account) return fail(404, { email, message: 'No account found for this email address.' });

    return { email: account.email, account, canAssign: account.id !== admin.id };
  },
  assignRole: async ({ locals, request }) => {
    const admin = requireAdmin(locals.user);
    const form = await request.formData();
    const accountId = form.get('accountId');
    const role = form.get('role');
    if (typeof accountId !== 'string' || !accountId || !isAssignableRole(role)) {
      return fail(400, { message: 'Find an account and choose Editor or Admin.' });
    }

    const result = await assignAccountRole(db, admin.id, accountId, role);
    if (result.status === 'own-account') return fail(400, { message: 'Choose another account.' });
    if (result.status === 'forbidden') error(403, 'Only Admins can manage account roles.');
    if (result.status === 'account-not-found') return fail(404, { message: 'That account could not be found.' });

    return { email: result.account.email, account: result.account, canAssign: true, saved: true };
  }
};
