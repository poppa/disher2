import { expect, test } from 'vitest';
import { recipeTags, suggestRecipeTags } from './tags.ts';

test('recipe tags reuse equivalent spellings and keep the first entered label', () => {
  expect(recipeTags(['  Café  Dinner ', 'CAFE\tdinner', 'cafe dinner', '', 'Weeknight'])).toEqual([
    { key: 'cafe dinner', name: 'Café Dinner' }, { key: 'weeknight', name: 'Weeknight' }
  ]);
});

test('recipe tag suggestions prioritize exact matches and recognize close spellings', () => {
  const tags = recipeTags(['Gluten free', 'Gluten-free', 'Gluten free baking', 'Café', 'Seasonal']);
  expect(suggestRecipeTags('  CAFE ', tags).map(({ name }) => name)).toEqual(['Café']);
  expect(suggestRecipeTags('glutten free', tags).map(({ name }) => name)).toContain('Gluten free');
  expect(suggestRecipeTags('glutne free', tags).map(({ name }) => name)).toContain('Gluten free');
  expect(suggestRecipeTags('Gluten free', tags)[0]?.name).toBe('Gluten free');
  expect(suggestRecipeTags('seasonal', tags).map(({ name }) => name)).toEqual(['Seasonal']);
});
