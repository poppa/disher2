import { expect, test } from 'vitest'
import { isRecipeSlug, recipeSlugSuggestion } from './slugs.ts'

test('recipe slug suggestions fold accents and separate words with hyphens', () => {
  expect(recipeSlugSuggestion('  Ärtsoppa & crème fraîche!  ')).toBe(
    'artsoppa-creme-fraiche',
  )
  expect(recipeSlugSuggestion('湯')).toBe('recipe')
})

test('slugs use lowercase ASCII words and leave existing route names available', () => {
  expect(isRecipeSlug('beetroot-tartar-2')).toBe(true)
  for (const slug of [
    'drafts',
    'Ärtsoppa',
    'two--words',
    '717e4190-cddb-4db1-9dfb-ebdc1a1ea17e',
  ]) {
    expect(isRecipeSlug(slug)).toBe(false)
  }
})
