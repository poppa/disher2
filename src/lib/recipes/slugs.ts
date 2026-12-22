import { isUuid } from '#lib/uuid.ts'

export const maxRecipeSlugLength = 100
export const invalidRecipeSlugMessage =
  'Use lowercase letters, digits, and single hyphens for the recipe slug. Choose an address outside the reserved paths.'
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const reservedSlug = 'drafts'

export function isRecipeSlug(value: string) {
  return (
    value.length <= maxRecipeSlugLength &&
    slugPattern.test(value) &&
    value !== reservedSlug &&
    !isUuid(value)
  )
}

export function recipeSlugSuggestion(title: string) {
  const base =
    title
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, maxRecipeSlugLength)
      .replace(/-$/, '') || 'recipe'
  return base === reservedSlug || isUuid(base) ? `${base}-recipe` : base
}

export function numberedRecipeSlug(base: string, number: number) {
  const suffix = `-${number}`
  return `${base.slice(0, maxRecipeSlugLength - suffix.length).replace(/-$/, '')}${suffix}`
}
