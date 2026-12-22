import { expect, test } from 'vitest'
import { recipeTagKey, recipeTags, suggestRecipeTags } from './tags.ts'

test('recipe tags reuse equivalent spellings and keep the first entered label', () => {
  expect(
    recipeTags([
      '  Café  Dinner ',
      'CAFE\tdinner',
      'cafe dinner',
      '',
      'Weeknight',
    ]),
  ).toEqual([
    { key: 'cafe dinner', name: 'Café Dinner' },
    { key: 'weeknight', name: 'Weeknight' },
  ])
})

test('tag keys preserve distinct vowel signs and keep case variants at the same browse link', () => {
  expect(recipeTags(['Straße', 'STRAẞE', 'दाल', 'दल'])).toEqual([
    { key: 'strasse', name: 'Straße' },
    { key: 'दाल', name: 'दाल' },
    { key: 'दल', name: 'दल' },
  ])
  expect(recipeTagKey(recipeTagKey('STRAẞE'))).toBe('strasse')
})

test('recipe tag suggestions prioritize exact matches and recognize close spellings', () => {
  const tags = recipeTags([
    'Gluten free',
    'Gluten-free',
    'Gluten free baking',
    'Café',
    'Seasonal',
  ])
  expect(suggestRecipeTags('  CAFE ', tags).map(({ name }) => name)).toEqual([
    'Café',
  ])
  expect(
    suggestRecipeTags('glutten free', tags).map(({ name }) => name),
  ).toContain('Gluten free')
  expect(
    suggestRecipeTags('glutne free', tags).map(({ name }) => name),
  ).toContain('Gluten free')
  expect(suggestRecipeTags('Gluten free', tags)[0]?.name).toBe('Gluten free')
  expect(suggestRecipeTags('seasonal', tags).map(({ name }) => name)).toEqual([
    'Seasonal',
  ])
  expect(suggestRecipeTags('bqb', recipeTags(['BBQ']))[0]?.name).toBe('BBQ')
})
