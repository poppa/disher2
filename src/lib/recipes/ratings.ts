export const ratingMinimum = 1;
export const ratingMaximum = 5;
export const halfPointsPerRatingPoint = 2;
export const ratingSummaryDecimalPlaces = 1;
export const invalidRecipeRatingMessage = 'Choose a rating from 1 to 5 in half-point increments.';

export const recipeRatingOptions = Array.from({
  length: (ratingMaximum - ratingMinimum) * halfPointsPerRatingPoint + 1
}, (_, index) => ratingMinimum + index / halfPointsPerRatingPoint);

export function parseRecipeRating(value: unknown) {
  if (typeof value !== 'string' || !/^\d+(?:\.(?:0+|50*))?$/.test(value)) return;
  const score = Number(value);
  if (score >= ratingMinimum && score <= ratingMaximum) return score * halfPointsPerRatingPoint;
}
