import { expect, test } from 'vitest';
import { isCategoryOrSubcategory } from './tree.ts';

test('a category and its descendants are inside its own subtree', () => {
  const categories = [
    { id: 'mains', name: 'Main course', parentId: null },
    { id: 'pasta', name: 'Pasta', parentId: 'mains' },
    { id: 'filled', name: 'Filled pasta', parentId: 'pasta' },
    { id: 'dessert', name: 'Dessert', parentId: null }
  ];

  expect(isCategoryOrSubcategory(categories, 'mains', 'mains')).toBe(true);
  expect(isCategoryOrSubcategory(categories, 'mains', 'filled')).toBe(true);
  expect(isCategoryOrSubcategory(categories, 'pasta', 'mains')).toBe(false);
  expect(isCategoryOrSubcategory(categories, 'mains', 'dessert')).toBe(false);
});
