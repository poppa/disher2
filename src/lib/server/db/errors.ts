import { DrizzleQueryError } from 'drizzle-orm'
import { DatabaseError } from 'pg'
import { recipeCategoryForeignKey } from './schema.ts'

const foreignKeyViolation = '23503'

export function isRecipeCategoryConflict(error: unknown) {
  const cause = error instanceof DrizzleQueryError ? error.cause : error
  return (
    cause instanceof DatabaseError &&
    cause.code === foreignKeyViolation &&
    cause.constraint === recipeCategoryForeignKey
  )
}
