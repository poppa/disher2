import { expect, test } from 'vitest';
import { parseRecipeRatingHalfPoints, recipeRatingOptions } from './ratings.ts';

test('recipe ratings allow whole and half points from one to five', () => {
  expect(recipeRatingOptions).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
  expect(parseRecipeRatingHalfPoints('1')).toBe(2);
  expect(parseRecipeRatingHalfPoints('3.5')).toBe(7);
  expect(parseRecipeRatingHalfPoints('5.0')).toBe(10);
});

test.each(['', '0.5', '5.5', '2.25', '3.5000000000000001', 'Infinity', '0x3', null])(
  'rejects %s as a recipe rating', (rating) => {
    expect(parseRecipeRatingHalfPoints(rating)).toBeUndefined();
  }
);
