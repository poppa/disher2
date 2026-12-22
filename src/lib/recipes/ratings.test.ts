import { expect, test } from 'vitest'
import {
  parseRecipeRatingHalfPoints,
  ratingStars,
  recipeRatingOptions,
} from './ratings.ts'

test.each([
  [null, ['outline', 'outline', 'outline', 'outline', 'outline']],
  [1, ['full', 'outline', 'outline', 'outline', 'outline']],
  [3.5, ['full', 'full', 'full', 'half', 'outline']],
  [4.2, ['full', 'full', 'full', 'full', 'outline']],
  [4.3, ['full', 'full', 'full', 'full', 'half']],
  [4.7, ['full', 'full', 'full', 'full', 'half']],
  [4.8, ['full', 'full', 'full', 'full', 'full']],
  [5, ['full', 'full', 'full', 'full', 'full']],
] as const)(
  'a score of %s is drawn to the nearest half star',
  (score, expected) => {
    expect(ratingStars(score)).toEqual(expected)
  },
)

test('recipe ratings allow whole and half points from one to five', () => {
  expect(recipeRatingOptions).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5])
  expect(parseRecipeRatingHalfPoints('1')).toBe(2)
  expect(parseRecipeRatingHalfPoints('3.5')).toBe(7)
  expect(parseRecipeRatingHalfPoints('5.0')).toBe(10)
})

test.each([
  '',
  '0.5',
  '5.5',
  '2.25',
  '3.5000000000000001',
  'Infinity',
  '0x3',
  null,
])('rejects %s as a recipe rating', (rating) => {
  expect(parseRecipeRatingHalfPoints(rating)).toBeUndefined()
})
