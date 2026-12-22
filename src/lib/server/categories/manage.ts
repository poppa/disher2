import { asc, eq, sql } from 'drizzle-orm'
import { roles } from '#lib/roles.ts'
import type { Database } from '../db/connect.ts'
import { isRecipeCategoryConflict } from '../db/errors.ts'
import { category, user } from '../db/schema.ts'
import { isCategoryOrSubcategory, type Category } from './tree.ts'

export type CategoryDetails = Pick<Category, 'name' | 'parentId'>
export type CategoryChange =
  | { kind: 'create'; details: CategoryDetails }
  | {
      kind: 'update'
      id: string
      expected: CategoryDetails
      details: CategoryDetails
    }
  | { kind: 'delete'; id: string; expected: CategoryDetails }

// Serialize tree edits so concurrent moves cannot each validate against an old hierarchy.
const lockCategoryChanges = sql`lock table ${category} in share row exclusive mode`

export function listCategories(db: Pick<Database, 'select'>) {
  return db
    .select()
    .from(category)
    .orderBy(asc(category.name), asc(category.id))
}

export function manageCategory(
  db: Database,
  adminId: string,
  change: CategoryChange,
) {
  return db
    .transaction(async (tx) => {
      const [admin] = await tx
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, adminId))
        .for('share')
      if (admin?.role !== roles.admin) return { status: 'forbidden' } as const

      await tx.execute(lockCategoryChanges)
      const categories = await listCategories(tx)
      if (change.kind !== 'create') {
        const current = categories.find(({ id }) => id === change.id)
        if (!current) return { status: 'not-found' } as const
        if (
          current.name !== change.expected.name ||
          current.parentId !== change.expected.parentId
        ) {
          return { status: 'stale' } as const
        }
      }

      if (change.kind === 'delete') {
        if (categories.some(({ parentId }) => parentId === change.id)) {
          return { status: 'has-subcategories' } as const
        }
        await tx.delete(category).where(eq(category.id, change.id))
        return { status: 'deleted' } as const
      }

      const { parentId } = change.details
      if (parentId !== null) {
        if (!categories.some(({ id }) => id === parentId))
          return { status: 'parent-not-found' } as const
        if (
          change.kind === 'update' &&
          isCategoryOrSubcategory(categories, change.id, parentId)
        ) {
          return { status: 'invalid-parent' } as const
        }
      }

      if (change.kind === 'create') {
        const [created] = await tx
          .insert(category)
          .values(change.details)
          .returning({ id: category.id })
        return { status: 'created', id: created.id } as const
      }

      await tx
        .update(category)
        .set(change.details)
        .where(eq(category.id, change.id))
      return { status: 'updated', id: change.id } as const
    })
    .catch((error: unknown) => {
      if (change.kind === 'delete' && isRecipeCategoryConflict(error))
        return { status: 'has-recipes' } as const
      throw error
    })
}
