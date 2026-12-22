import { and, eq, sql } from 'drizzle-orm'
import { roles, type AssignableRole } from '#lib/roles.ts'
import type { Database } from '../db/connect.ts'
import { user } from '../db/schema.ts'

const accountFields = { id: user.id, email: user.email, role: user.role }

// Serialize role writes so authorization and first-Admin checks use current account data.
const lockRoleChanges = sql`lock table ${user} in share row exclusive mode`

function matchingEmail(email: string) {
  return eq(user.email, email.trim().toLowerCase())
}

export async function findAccountByEmail(db: Database, email: string) {
  const [account] = await db
    .select(accountFields)
    .from(user)
    .where(matchingEmail(email))
  return account
}

export function bootstrapFirstAdmin(db: Database, email: string) {
  return db.transaction(async (tx) => {
    await tx.execute(lockRoleChanges)
    const [existingAdmin] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.role, roles.admin))
      .limit(1)
    if (existingAdmin) return { status: 'admin-exists' } as const

    const [account] = await tx
      .update(user)
      .set({ role: roles.admin, updatedAt: new Date() })
      .where(and(matchingEmail(email), eq(user.emailVerified, true)))
      .returning(accountFields)

    return account
      ? ({ status: 'promoted', account } as const)
      : ({ status: 'account-not-found' } as const)
  })
}

export function assignAccountRole(
  db: Database,
  adminId: string,
  accountId: string,
  role: AssignableRole,
) {
  if (adminId === accountId) return { status: 'own-account' } as const

  return db.transaction(async (tx) => {
    await tx.execute(lockRoleChanges)
    const [admin] = await tx
      .select({ role: user.role })
      .from(user)
      .where(eq(user.id, adminId))
    if (admin?.role !== roles.admin) return { status: 'forbidden' } as const

    const [account] = await tx
      .update(user)
      .set({ role, updatedAt: new Date() })
      .where(eq(user.id, accountId))
      .returning(accountFields)

    return account
      ? ({ status: 'assigned', account } as const)
      : ({ status: 'account-not-found' } as const)
  })
}
